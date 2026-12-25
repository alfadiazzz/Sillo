<?php

namespace App\Services\Reports;

use App\Enums\AllocationStatus;
use App\Enums\OrderStatus;
use App\Models\OrderItem;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

/**
 * Untung per parfum dari pesanan yang dibayar dalam satu periode. Harga, modal, dan biaya bayar
 * dibaca dari salinan di pesanan, jadi mengubah harga parfum tidak mengubah laporan lama.
 *
 * @phpstan-type Row array{name: string, sold: int, sales: int, cost: int, fee: int, profit: int}
 */
class ProfitReport
{
    /** @return Collection<int, Row> yang untungnya paling besar lebih dulu */
    public function rows(CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        return OrderItem::query()
            ->whereHas('order', fn ($order) => $order
                ->whereIn('status', OrderStatus::SOLD)
                ->whereBetween('paid_at', [$from->utc(), $to->utc()]))
            ->with('perfume:id,name')
            ->withSum(['allocations' => fn ($allocations) => $allocations->where('status', '!=', AllocationStatus::Released)], 'cost')
            ->get()
            ->groupBy('perfume_id')
            ->map(function (Collection $items) {
                $sales = (int) $items->sum(fn (OrderItem $item) => $item->unit_price * $item->quantity - $item->discount);
                $cost = (int) $items->sum('allocations_sum_cost');
                $fee = (int) $items->sum('payment_fee');

                return [
                    'name' => $items->first()->perfume->name ?? $items->first()->perfume_name ?? '',
                    'sold' => (int) $items->sum('quantity'),
                    'sales' => $sales,
                    'cost' => $cost,
                    'fee' => $fee,
                    'profit' => $sales - $cost - $fee,
                ];
            })
            ->sortByDesc('profit')
            ->values()
            ->toBase();
    }
}
