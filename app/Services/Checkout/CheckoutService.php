<?php

namespace App\Services\Checkout;

use App\Enums\OrderStatus;
use App\Exceptions\InsufficientStockException;
use App\Exceptions\ShippingUnavailableException;
use App\Mail\OrderMail;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Setting;
use App\Models\Voucher;
use App\Models\VoucherUse;
use App\Services\Orders\OrderStateMachine;
use App\Services\Shipping\ShippingService;
use App\Services\Stock\StockService;
use App\Support\Money;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class CheckoutService
{
    public const HOLD_MINUTES = 60;

    /** Tanpa huruf dan angka yang mirip, supaya nomor pesanan mudah dibaca dan diketik. */
    private const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

    public function __construct(
        private readonly PricingService $pricing,
        private readonly ShippingService $shipping,
        private readonly StockService $stock,
    ) {}

    /**
     * Membuat pesanan dan menahan stoknya. Kunci checkout yang sama selalu menghasilkan pesanan yang sama.
     *
     * @throws ValidationException
     */
    public function place(Cart $cart, CheckoutData $data): Order
    {
        $existing = $this->existing($data);

        if ($existing !== null) {
            return $existing;
        }

        if (Setting::salesClosed()) {
            throw ValidationException::withMessages(['cart' => 'Penjualan sedang ditutup. Isi keranjangmu tetap tersimpan.']);
        }

        $quote = $this->pricing->quote($cart);

        if ($quote->lines === [] || $quote->hasSoldOut()) {
            throw ValidationException::withMessages(['cart' => 'Ada parfum yang stoknya tidak cukup lagi. Periksa keranjangmu.']);
        }

        if ($quote->voucherProblem !== null) {
            throw ValidationException::withMessages(['cart' => $quote->voucherProblem]);
        }

        [$rate, $weight] = $this->rate($quote, $data);
        $total = $quote->total() + $rate['cost'];

        if ($total !== $data->expectedTotal) {
            throw ValidationException::withMessages(['cart' => 'Totalnya berubah menjadi '.Money::format($total).'. Periksa lagi sebelum memesan.']);
        }

        try {
            $order = DB::transaction(fn () => $this->create($quote, $data, $rate, $weight), 3);
        } catch (InsufficientStockException) {
            throw ValidationException::withMessages(['cart' => 'Salah satu parfum baru saja dibeli orang lain. Periksa keranjangmu.']);
        } catch (UniqueConstraintViolationException $e) {
            // Klik ganda: permintaan kembarannya sudah lebih dulu membuat pesanan.
            return $this->existing($data) ?? throw $e;
        }

        Mail::to($order->email)->queue(new OrderMail($order, OrderStatus::AwaitingPayment));

        return $order;
    }

    /** Email ikut dicocokkan, karena pemilik kunci yang sama akan diberi akses ke pesanannya. */
    private function existing(CheckoutData $data): ?Order
    {
        $order = Order::query()->firstWhere('checkout_key', $data->key);
        abort_if($order !== null && $order->email !== $data->email, 404);

        return $order;
    }

    /** @return array{array{key: string, name: string, cost: int, etd: string}, int} */
    private function rate(Quote $quote, CheckoutData $data): array
    {
        if (! $this->shipping->serves($data->destination['province'])) {
            throw ValidationException::withMessages(['destination' => 'Kami belum bisa mengirim ke provinsi ini.']);
        }

        try {
            $weight = $this->shipping->weigh($quote);
            $rates = array_column($this->shipping->rates($data->destination['id'], $weight), null, 'key');
        } catch (ShippingUnavailableException) {
            throw ValidationException::withMessages(['courier' => 'Ongkir belum bisa dihitung. Coba lagi sebentar lagi.']);
        }

        return [
            $rates[$data->courier] ?? throw ValidationException::withMessages(['courier' => 'Pilih kurir yang tersedia.']),
            $weight,
        ];
    }

    /** @param  array{key: string, name: string, cost: int, etd: string}  $rate */
    private function create(Quote $quote, CheckoutData $data, array $rate, int $weight): Order
    {
        $order = (new Order)->forceFill([
            'number' => $this->number(),
            'checkout_key' => $data->key,
            'user_id' => $data->userId,
            'status' => OrderStatus::AwaitingPayment,
            'name' => $data->name,
            'email' => $data->email,
            'phone' => $data->phone,
            'address' => $data->address,
            'address_note' => $data->addressNote,
            'destination_id' => $data->destination['id'],
            'destination_label' => $data->destination['label'],
            'courier' => $rate['key'],
            'courier_name' => $rate['name'],
            'courier_etd' => $rate['etd'],
            'weight' => $weight,
            'items_total' => $quote->itemsTotal,
            'pack_discount' => $quote->packDiscount,
            'voucher_discount' => $quote->voucherDiscount,
            'voucher_code' => $quote->voucher?->code,
            'shipping_cost' => $rate['cost'],
            'total' => $quote->total() + $rate['cost'],
            'expires_at' => now()->addMinutes(self::HOLD_MINUTES),
        ]);
        $order->save();

        if ($quote->voucher !== null) {
            $this->useVoucher($quote->voucher, $order, $quote->itemsTotal - $quote->packDiscount);
        }

        $packs = array_flip(array_keys($quote->packs));

        foreach ($quote->lines as $line) {
            (new OrderItem)->forceFill([
                'order_id' => $order->id,
                'perfume_id' => $line->perfume?->id,
                'perfume_name' => $line->perfume?->name,
                'size' => $line->size,
                'quantity' => $line->quantity,
                'unit_price' => $line->price,
                'discount' => $line->discount,
                'pack' => $line->pack === null ? null : $packs[$line->pack] + 1,
            ])->save();
        }

        $this->stock->reserve($order);
        OrderStateMachine::log($order, note: 'Pesanan dibuat');

        return $order;
    }

    /** Voucher dikunci dulu, supaya kuota terakhir tidak terpakai dua kali. */
    private function useVoucher(Voucher $voucher, Order $order, int $subtotal): void
    {
        $locked = Voucher::query()->lockForUpdate()->findOrFail($voucher->id);
        // Dibaca dengan kunci juga, karena hitungan biasa bisa berasal dari snapshot lama.
        // PostgreSQL menolak count() yang dikunci, jadi barisnya diambil lalu dihitung di sini.
        $used = count($locked->uses()->lockForUpdate()->get(['id']));

        if ($locked->problem($subtotal) !== null || ($locked->quota !== null && $used >= $locked->quota)) {
            throw ValidationException::withMessages(['cart' => 'Voucher ini baru saja habis atau berakhir. Lepas dulu di keranjang.']);
        }

        VoucherUse::create(['voucher_id' => $locked->id, 'order_id' => $order->id]);
    }

    private function number(): string
    {
        $pick = fn () => self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];

        do {
            $number = 'SLO-'.implode('', array_map($pick, range(1, 4))).'-'.implode('', array_map($pick, range(1, 4)));
        } while (Order::query()->where('number', $number)->exists());

        return $number;
    }
}
