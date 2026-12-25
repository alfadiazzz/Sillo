<?php

namespace App\Support;

use App\Models\Order;
use Illuminate\Http\Request;

/**
 * Pesanan hanya terbuka untuk pemilik akunnya, atau untuk browser yang membuatnya, membuka tautan
 * dari email, atau mengisi nomor dan email yang cocok. Yang lain mendapat 404.
 */
final class OrderAccess
{
    private const SESSION = 'pesanan_terbuka';

    public static function grant(Request $request, Order $order): void
    {
        $ids = [...(array) $request->session()->get(self::SESSION, []), $order->id];
        $request->session()->put(self::SESSION, array_slice(array_values(array_unique($ids)), -20));
    }

    public static function check(Request $request, Order $order): void
    {
        $owns = $order->user_id !== null && $order->user_id === $request->user()?->id;

        abort_unless($owns || in_array($order->id, (array) $request->session()->get(self::SESSION, []), true), 404);
    }
}
