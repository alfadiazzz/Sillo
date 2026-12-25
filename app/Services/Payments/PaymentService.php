<?php

namespace App\Services\Payments;

use App\Enums\OrderStatus;
use App\Exceptions\InsufficientStockException;
use App\Exceptions\PaymentUnavailableException;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentNotification;
use App\Services\Orders\OrderStateMachine;
use App\Services\Stock\StockService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PaymentService
{
    public function __construct(
        private readonly PaymentGateway $gateway,
        private readonly OrderStateMachine $orders,
        private readonly StockService $stock,
    ) {}

    /**
     * Token dibuat sekali per pesanan, karena Midtrans menolak nomor pesanan yang sama dua kali.
     *
     * @throws PaymentUnavailableException
     */
    public function open(Order $order): Payment
    {
        $payment = $order->payment ?? (new Payment)->forceFill(['order_id' => $order->id]);

        if ($payment->token === null) {
            $payment->forceFill($this->gateway->open($order))->save();
            $order->setRelation('payment', $payment);
        }

        return $payment;
    }

    /**
     * Menanyakan status langsung ke Midtrans, untuk notifikasi yang terlambat atau tidak sampai.
     *
     * @throws PaymentUnavailableException
     */
    public function sync(Order $order): void
    {
        $payload = $this->gateway->status($order);

        if ($payload !== null && $this->gateway->hasValidSignature($payload)) {
            $this->handle($payload);
        }
    }

    /**
     * Memproses notifikasi yang tanda tangannya sudah diperiksa. Aman dipanggil berulang dan tidak berurutan.
     *
     * @param  array<string, mixed>  $payload
     */
    public function handle(array $payload): void
    {
        $text = fn (string $key): string => is_scalar($payload[$key] ?? null) ? (string) $payload[$key] : '';
        $event = hash('sha256', implode('|', array_map($text, [
            'order_id', 'transaction_id', 'transaction_status', 'status_code', 'fraud_status', 'gross_amount',
        ])));
        $record = PaymentNotification::query()->createOrFirst(['event_key' => $event], ['payload' => $payload]);
        $order = Order::query()->firstWhere('number', $text('order_id'));

        if ($order === null) {
            $record->forceFill(['problem' => 'Nomor pesanan tidak dikenal.', 'processed_at' => now()])->save();

            return;
        }

        DB::transaction(function () use ($record, $order, $text) {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            $record = PaymentNotification::query()->lockForUpdate()->findOrFail($record->id);

            if ($record->processed_at !== null) {
                return;
            }

            $record->forceFill([
                'order_id' => $order->id,
                'problem' => $this->apply($order, $text),
                'processed_at' => now(),
            ])->save();
        }, 3);
    }

    /**
     * @param  callable(string): string  $text
     * @return string|null masalah yang perlu dilihat admin
     */
    private function apply(Order $order, callable $text): ?string
    {
        $status = $text('transaction_status');
        $paid = $status === 'settlement' || ($status === 'capture' && $text('fraud_status') === 'accept');
        $payment = Payment::query()->firstWhere('order_id', $order->id) ?? new Payment;
        $payment->order_id = $order->id;

        // Kabar lain, termasuk pending yang datang belakangan, tidak boleh menimpa catatan lunas.
        if ($order->paid_at !== null) {
            return null;
        }

        if ($paid && ! preg_match('/^'.$order->total.'(\.0+)?$/', $text('gross_amount'))) {
            Log::error('Jumlah pembayaran tidak cocok.', ['order' => $order->number]);

            return "Jumlah yang dibayar ({$text('gross_amount')}) tidak sama dengan total pesanan ({$order->total}).";
        }

        $payment->forceFill([
            'transaction_id' => $text('transaction_id') ?: null,
            'method' => $text('payment_type') ?: null,
            'status' => $status,
        ])->save();
        $order->setRelation('payment', $payment);

        if ($paid) {
            $this->settle($order);
        }

        return null;
    }

    private function settle(Order $order): void
    {
        $note = 'Dibayar lewat '.($order->payment?->methodLabel() ?? 'Midtrans');

        if ($order->status === OrderStatus::Cancelled) {
            $this->orders->transition($order, OrderStatus::NeedsRefund, note: "{$note} setelah pesanan dibatalkan");

            return;
        }

        if ($order->status === OrderStatus::Expired) {
            try {
                $this->stock->reserve($order);
            } catch (InsufficientStockException) {
                $this->orders->transition($order, OrderStatus::NeedsRefund, note: "{$note} setelah waktunya habis, stok tidak cukup");

                return;
            }

            $note .= ' setelah waktunya habis, stok masih ada';
        }

        $this->orders->transition($order, OrderStatus::Paid, note: $note);
    }
}
