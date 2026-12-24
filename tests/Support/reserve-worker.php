<?php

/*
 * Proses terpisah untuk ConcurrentReservationTest. Argumen: folder penanda, nama proses,
 * nama proses lawan, lalu id pesanan. Setiap giliran dimulai setelah kedua proses siap.
 */

use App\Exceptions\InsufficientStockException;
use App\Models\Order;
use App\Services\Stock\StockService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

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

foreach (array_slice($argv, 4) as $round => $orderId) {
    $order = Order::findOrFail($orderId);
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
        $stock->reserve($order);
        $results[] = 'berhasil';
    } catch (InsufficientStockException) {
        $results[] = 'habis';
    }
}

echo json_encode($results);
