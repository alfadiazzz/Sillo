<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AllocationStatus;
use App\Http\Controllers\Controller;
use App\Models\Bottle;
use App\Models\BottleAllocation;
use App\Models\User;
use App\Services\Orders\PourService;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class PourController extends Controller
{
    public function index(): Response
    {
        $waiting = PourService::waiting()->pluck('id');
        // Yang baru dicentang tetap terlihat di botol yang belum selesai, supaya tidak ragu sudah dituang atau belum.
        $allocations = BottleAllocation::query()
            ->whereIn('bottle_id', BottleAllocation::query()->whereKey($waiting)->select('bottle_id'))
            ->where(fn (Builder $query) => $query
                ->whereKey($waiting)
                ->orWhere(fn (Builder $query) => $query
                    ->where('status', AllocationStatus::Poured)
                    ->where('poured_at', '>=', now('Asia/Jakarta')->startOfDay()->utc())))
            ->with(['bottle.perfume', 'orderItem.order'])
            ->orderBy('id')
            ->get();

        return Inertia::render('admin/daftar-tuang', [
            'waiting' => $waiting->count(),
            'bottles' => $allocations->groupBy('bottle_id')->values()->map(function ($group) {
                /** @var Bottle $bottle */
                $bottle = $group->firstOrFail()->bottle;

                return [
                    ...$bottle->only(['id', 'batch_code', 'remaining', 'initial_volume']),
                    'name' => $bottle->perfume->name ?? '',
                    'decants' => $group->map(fn (BottleAllocation $allocation) => [
                        'id' => $allocation->id,
                        'size' => $allocation->size,
                        'order' => $allocation->orderItem?->order?->number,
                        'poured_at' => $allocation->poured_at,
                    ])->values(),
                ];
            }),
        ]);
    }

    public function store(BottleAllocation $allocation, PourService $pours, #[CurrentUser] User $user): RedirectResponse
    {
        if (! $pours->pour($allocation, $user)) {
            Inertia::flash('toast', ['type' => 'info', 'message' => 'Decant ini sudah dituang atau pesanannya berubah.']);
        }

        return back();
    }
}
