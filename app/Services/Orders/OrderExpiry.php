<?php

namespace App\Services\Orders;

use App\Enums\OrderStatus;
use App\Exceptions\InvalidOrderTransitionException;
use App\Exceptions\PaymentUnavailableException;
use App\Models\Order;
use App\Services\Payments\PaymentService;

/**
 * Menutup pesanan yang waktu bayarnya habis dan melepas stoknya.
 */
class OrderExpiry
{
    /** Kalau Midtrans tidak menjawab, stok ditahan paling lama selama ini setelah batas waktu. */
    private const PATIENCE_MINUTES = 10;

    public function __construct(
        private readonly PaymentService $payments,
        private readonly OrderStateMachine $orders,
    ) {}

    public function run(): int
    {
        $due = Order::query()
            ->where('status', OrderStatus::AwaitingPayment)
            ->where('expires_at', '<=', now())
            ->orderBy('id')
            ->get();

        return $due->filter($this->expire(...))->count();
    }

    public function expire(Order $order): bool
    {
        try {
            // Pembayaran yang notifikasinya belum sampai masih bisa diselamatkan di sini.
            $this->payments->sync($order);
        } catch (PaymentUnavailableException) {
            if ($order->expires_at?->addMinutes(self::PATIENCE_MINUTES)->isFuture()) {
                return false;
            }
        }

        if ($order->refresh()->status !== OrderStatus::AwaitingPayment) {
            return false;
        }

        try {
            $this->orders->transition($order, OrderStatus::Expired, note: 'Waktu bayar habis, stok dilepas');
        } catch (InvalidOrderTransitionException) {
            return false; // Terbayar tepat saat hendak ditutup.
        }

        return true;
    }
}
