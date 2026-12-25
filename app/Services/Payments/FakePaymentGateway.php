<?php

namespace App\Services\Payments;

use App\Models\Order;
use Illuminate\Support\Str;

/**
 * Pengganti Midtrans untuk komputer lokal dan tes. Pembayaran dicoba lewat halaman tiruan yang
 * mengirim notifikasi bertanda tangan ke jalur yang sama dengan notifikasi asli.
 */
class FakePaymentGateway implements PaymentGateway
{
    /** @var array<string, array<string, mixed>> hasil cek status per nomor pesanan, diisi dari tes */
    public array $statuses = [];

    public function open(Order $order): array
    {
        return ['token' => 'tiruan-'.Str::random(12), 'redirect_url' => route('fake-payment.show', $order)];
    }

    public function status(Order $order): ?array
    {
        return $this->statuses[$order->number] ?? null;
    }

    public function hasValidSignature(array $payload): bool
    {
        return Signature::matches($payload, $this->key());
    }

    public function script(): null
    {
        return null;
    }

    /** @return array<string, mixed> */
    public function notification(Order $order, string $status, string $method = 'qris', ?int $amount = null): array
    {
        $payload = [
            'order_id' => $order->number,
            'transaction_id' => 'tiruan-'.$order->id,
            'transaction_status' => $status,
            'status_code' => match ($status) {
                'settlement' => '200',
                'pending' => '201',
                default => '202',
            },
            'gross_amount' => ($amount ?? $order->total).'.00',
            'payment_type' => $method,
            'fraud_status' => 'accept',
        ];

        return [...$payload, 'signature_key' => Signature::make($payload, $this->key())];
    }

    private function key(): string
    {
        return 'tiruan'.config()->string('app.key');
    }
}
