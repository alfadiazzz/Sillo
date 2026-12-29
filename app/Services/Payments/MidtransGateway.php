<?php

namespace App\Services\Payments;

use App\Exceptions\PaymentUnavailableException;
use App\Models\Order;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

/**
 * https://docs.midtrans.com/reference/backend-integration
 */
class MidtransGateway implements PaymentGateway
{
    private const METHODS = ['gopay', 'other_qris', 'bank_transfer', 'echannel'];

    public function __construct(
        private readonly string $serverKey,
        private readonly string $clientKey,
        private readonly string $signatureKey,
        private readonly bool $production,
    ) {}

    public function open(Order $order): array
    {
        $response = $this->send(fn (PendingRequest $http) => $http->post($this->snapUrl().'/snap/v1/transactions', [
            'transaction_details' => ['order_id' => $order->number, 'gross_amount' => $order->total],
            'enabled_payments' => self::METHODS,
            'customer_details' => ['first_name' => $order->name, 'email' => $order->email, 'phone' => $order->phone],
            'expiry' => [
                // Tanpa start_time, hitungan Midtrans baru mulai saat pembeli memilih cara bayar.
                'start_time' => $order->created_at->timezone('Asia/Jakarta')->format('Y-m-d H:i:s O'),
                'unit' => 'minute',
                'duration' => (int) $order->created_at->diffInMinutes($order->expires_at),
            ],
            'callbacks' => ['finish' => route('orders.show', $order)],
        ]));

        if (! is_string($response['token'] ?? null) || ! is_string($response['redirect_url'] ?? null)) {
            throw new PaymentUnavailableException('Midtrans tidak memberi token pembayaran.');
        }

        return ['token' => $response['token'], 'redirect_url' => $response['redirect_url']];
    }

    public function status(Order $order): ?array
    {
        $response = $this->send(fn (PendingRequest $http) => $http->get($this->apiUrl()."/v2/{$order->number}/status"));

        // Transaksi yang belum ada dibalas dengan kode 404 di dalam isinya.
        return ($response['status_code'] ?? null) === '404' ? null : $response;
    }

    public function hasValidSignature(array $payload): bool
    {
        return Signature::matches($payload, $this->signatureKey);
    }

    public function script(): array
    {
        return ['url' => $this->snapUrl().'/snap/snap.js', 'key' => $this->clientKey];
    }

    /**
     * @param  callable(PendingRequest): mixed  $request
     * @return array<string, mixed>
     */
    private function send(callable $request): array
    {
        try {
            $response = $request(Http::withBasicAuth($this->serverKey, '')->acceptJson()->asJson()->connectTimeout(5)->timeout(15));
        } catch (ConnectionException $e) {
            throw new PaymentUnavailableException('Midtrans tidak bisa dihubungi.', previous: $e);
        }

        if ($response->failed() && $response->status() !== 404) {
            throw new PaymentUnavailableException("Midtrans menolak permintaan dengan kode {$response->status()}.");
        }

        return (array) $response->json();
    }

    private function snapUrl(): string
    {
        return $this->production ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
    }

    private function apiUrl(): string
    {
        return $this->production ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
    }
}
