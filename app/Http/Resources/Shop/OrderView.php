<?php

namespace App\Http\Resources\Shop;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusChange;

/**
 * Pesanan seperti yang dilihat pembeli. Modal, biaya pembayaran, dan catatan admin sengaja tidak ada di sini.
 */
final class OrderView
{
    /** @return array<string, mixed> */
    public static function make(Order $order): array
    {
        $order->loadMissing(['items.perfume', 'shipment', 'payment', 'statusChanges']);

        return [
            'number' => $order->number,
            'status' => $order->status,
            'statusLabel' => $order->status->label(),
            'createdAt' => $order->created_at,
            'expiresAt' => $order->expires_at,
            'paidAt' => $order->paid_at,
            'completesAt' => $order->shipped_at?->addDays(7),
            'items' => $order->items->map(fn (OrderItem $item) => [
                'id' => $item->id,
                'name' => $item->perfume_name,
                'brand' => $item->perfume->brand ?? '',
                'color' => $item->perfume?->scene_color,
                'size' => $item->size,
                'quantity' => $item->quantity,
                'total' => $item->unit_price * $item->quantity,
                'pack' => $item->pack,
            ])->all(),
            'money' => [
                'count' => (int) $order->items->sum('quantity'),
                'items' => $order->items_total,
                'packDiscount' => $order->pack_discount,
                'voucherCode' => $order->voucher_code,
                'voucherDiscount' => $order->voucher_discount,
                'shipping' => $order->shipping_cost,
                'courier' => $order->courier_name,
                'total' => $order->total,
            ],
            'recipient' => [
                'name' => $order->name,
                'phone' => $order->phone,
                'address' => $order->address,
                'destination' => $order->destination_label,
            ],
            'shipment' => $order->shipment === null ? null : [
                'courier' => $order->shipment->courier_name,
                'number' => $order->shipment->tracking_number,
            ],
            'refundedAt' => $order->payment?->refunded_at,
            'steps' => $order->statusChanges->sortBy('id')
                ->mapWithKeys(fn (OrderStatusChange $change) => [$change->status->value => $change->created_at])
                ->all(),
            'reviewable' => $order->status === OrderStatus::Completed ? $order->unreviewed() : [],
            'canCancel' => $order->status === OrderStatus::AwaitingPayment,
        ];
    }
}
