<?php

namespace App\Services\Orders;

use App\Enums\AllocationStatus;
use App\Enums\OrderStatus;
use App\Models\BottleAllocation;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use App\Services\Stock\StockService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class PourService
{
    public function __construct(
        private readonly StockService $stock,
        private readonly OrderStateMachine $orders,
    ) {}

    /**
     * Decant dari pesanan yang sudah dibayar dan belum dituang.
     *
     * @return Builder<BottleAllocation>
     */
    public static function waiting(): Builder
    {
        return BottleAllocation::query()
            ->where('status', AllocationStatus::Reserved)
            ->whereHas('orderItem.order', fn (Builder $order) => $order->where('status', OrderStatus::Paid));
    }

    /**
     * Pesanannya menjadi "dituang" begitu decant terakhirnya selesai.
     *
     * @return bool false kalau decant ini sudah pernah dituang atau pesanannya tidak lagi menunggu dituang
     */
    public function pour(BottleAllocation $allocation, User $actor): bool
    {
        $orderId = OrderItem::query()->findOrFail($allocation->order_item_id)->order_id;

        return DB::transaction(function () use ($allocation, $actor, $orderId) {
            $order = Order::query()->lockForUpdate()->findOrFail($orderId);

            if ($order->status !== OrderStatus::Paid || ! $this->stock->pour($allocation, $actor)) {
                return false;
            }

            if ($order->allocations()->where('bottle_allocations.status', AllocationStatus::Reserved)->doesntExist()) {
                $this->orders->transition($order, OrderStatus::Poured, $actor, 'Semua decant dituang');
            }

            return true;
        }, 3);
    }
}
