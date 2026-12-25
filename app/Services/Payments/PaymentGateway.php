<?php

namespace App\Services\Payments;

use App\Exceptions\PaymentUnavailableException;
use App\Models\Order;

interface PaymentGateway
{
    /**
     * Membuka pembayaran untuk satu pesanan. Batas waktunya mengikuti `expires_at` pesanan.
     *
     * @return array{token: string, redirect_url: string}
     *
     * @throws PaymentUnavailableException
     */
    public function open(Order $order): array;

    /**
     * Status terakhir dalam bentuk yang sama dengan isi notifikasi, atau null kalau pembeli belum memilih cara bayar.
     *
     * @return array<string, mixed>|null
     *
     * @throws PaymentUnavailableException
     */
    public function status(Order $order): ?array;

    /** @param  array<string, mixed>  $payload */
    public function hasValidSignature(array $payload): bool;

    /**
     * Skrip jendela pembayaran untuk browser, atau null kalau pembeli diarahkan ke `redirect_url`.
     *
     * @return array{url: string, key: string}|null
     */
    public function script(): ?array;
}
