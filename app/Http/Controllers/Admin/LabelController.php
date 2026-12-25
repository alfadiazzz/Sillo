<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AllocationStatus;
use App\Http\Controllers\Controller;
use App\Models\BottleAllocation;
use App\Models\Order;
use App\Services\Orders\PourService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class LabelController extends Controller
{
    /** Decant yang menunggu dituang dan yang dituang hari ini, atau semua decant satu pesanan. */
    public function __invoke(Request $request): Response
    {
        $number = Str::upper(trim($request->string('pesanan')->value()));
        $order = $number === '' ? null : Order::query()->firstWhere('number', $number);

        $allocations = BottleAllocation::query()
            ->when($number !== '',
                fn (Builder $query) => $query
                    ->where('status', '!=', AllocationStatus::Released)
                    ->whereHas('orderItem', fn (Builder $item) => $item->where('order_id', $order->id ?? 0)),
                fn (Builder $query) => $query->where(fn (Builder $query) => $query
                    ->whereIn('id', PourService::waiting()->select('id'))
                    ->orWhere(fn (Builder $query) => $query
                        ->where('status', AllocationStatus::Poured)
                        ->where('poured_at', '>=', now('Asia/Jakarta')->startOfDay()->utc()))))
            ->with('orderItem')
            ->orderBy('bottle_id')->orderBy('id')
            ->get();

        return Inertia::render('admin/label', [
            'labels' => $allocations->map(fn (BottleAllocation $allocation) => [
                'id' => $allocation->id,
                'name' => $allocation->orderItem?->perfume_name,
                'size' => $allocation->size,
                'date' => $allocation->poured_at ?? now(),
            ]),
            'number' => $number,
        ]);
    }
}
