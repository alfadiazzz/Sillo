<?php

namespace App\Enums;

enum OrderStatus: string
{
    case AwaitingPayment = 'menunggu_bayar';
    case Paid = 'dibayar';
    case Poured = 'dituang';
    case Shipped = 'dikirim';
    case Completed = 'selesai';
    case Expired = 'kedaluwarsa';
    case Cancelled = 'dibatalkan';
    case NeedsRefund = 'perlu_refund';
    case Refunded = 'direfund';

    /** @return list<self> */
    public function next(): array
    {
        return match ($this) {
            self::AwaitingPayment => [self::Paid, self::Expired, self::Cancelled],
            self::Paid => [self::Poured, self::NeedsRefund],
            self::Poured => [self::Shipped, self::NeedsRefund],
            self::Shipped => [self::Completed, self::NeedsRefund],
            self::Expired => [self::Paid, self::NeedsRefund],
            self::Cancelled => [self::NeedsRefund],
            self::NeedsRefund => [self::Refunded],
            self::Completed, self::Refunded => [],
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::AwaitingPayment => 'Menunggu bayar',
            self::Paid => 'Dibayar',
            self::Poured => 'Dituang',
            self::Shipped => 'Dikirim',
            self::Completed => 'Selesai',
            self::Expired => 'Kedaluwarsa',
            self::Cancelled => 'Dibatalkan',
            self::NeedsRefund => 'Perlu refund',
            self::Refunded => 'Uang dikembalikan',
        };
    }

    /** Pesanan yang uangnya benar-benar menjadi penjualan. */
    public const SOLD = [self::Paid, self::Poured, self::Shipped, self::Completed];
}
