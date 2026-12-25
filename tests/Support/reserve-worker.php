<?php

/*
 * Proses terpisah untuk ConcurrentReservationTest. Argumen: folder penanda, nama proses,
 * nama proses lawan, lalu id pesanan, atau "voucher:<kode>:<id parfum>" untuk checkout penuh.
 * Setiap giliran dimulai setelah kedua proses siap.
 */

use App\Exceptions\InsufficientStockException;
use App\Models\Order;
use App\Services\Checkout\Cart;
use App\Services\Checkout\CheckoutData;
use App\Services\Checkout\CheckoutService;
use App\Services\Stock\StockService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

require __DIR__.'/../../vendor/autoload.php';

$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (! str_ends_with((string) DB::getDatabaseName(), '_test')) {
    fwrite(STDERR, 'Hanya boleh dijalankan di database tes.');
    exit(1);
}

[, $dir, $me, $other] = $argv;
$stock = $app->make(StockService::class);
$results = [];

// Parfumnya 50.000, voucher 10%, dan ongkir tiruannya 18.000.
$checkout = function (string $code, int $perfume) use ($app): void {
    $cart = new Cart;
    $cart->lines["{$perfume}-50"] = ['perfume' => $perfume, 'size' => 50, 'quantity' => 1, 'price' => 50_000];
    $cart->voucher = $code;
    $app->make(CheckoutService::class)->place($cart, new CheckoutData(
        (string) Str::uuid(), 'Pembeli Tes', 'pembeli@example.com', '081234567890', 'Jalan Contoh No. 1', null,
        ['id' => 1, 'label' => 'Coblong, Kota Bandung, Jawa Barat 40132', 'province' => 'JAWA BARAT'], 'jne:REG', 63_000, null,
    ));
};

foreach (array_slice($argv, 4) as $round => $job) {
    [$kind, $code, $perfume] = [...explode(':', $job), '', ''];
    $order = $kind === 'voucher' ? null : Order::findOrFail($job);
    touch("$dir/$me-$round");
    $deadline = microtime(true) + 20;

    while (! file_exists("$dir/$other-$round")) {
        clearstatcache();

        if (microtime(true) > $deadline) {
            fwrite(STDERR, 'Proses lawan tidak siap.');
            exit(1);
        }
    }

    try {
        $order === null ? $checkout($code, (int) $perfume) : $stock->reserve($order);
        $results[] = 'berhasil';
    } catch (InsufficientStockException|ValidationException) {
        $results[] = 'habis';
    }
}

echo json_encode($results);
