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
}
