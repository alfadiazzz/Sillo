<?php

namespace App\Http\Controllers\Admin;

use App\Enums\BottleStatus;
use App\Exceptions\StockAdjustmentException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdjustBottleRequest;
use App\Http\Requests\Admin\StoreBottleRequest;
use App\Http\Resources\Admin\BottleSummary;
use App\Http\Resources\Admin\ImageSummary;
use App\Models\Bottle;
use App\Models\Perfume;
use App\Models\StockMovement;
use App\Services\Stock\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BottleController extends Controller
{
    public function __construct(private readonly StockService $stock) {}

    public function create(Perfume $perfume): Response
    {
        return Inertia::render('admin/bottles/create', ['perfume' => $perfume->only(['id', 'name', 'brand'])]);
    }

    public function store(StoreBottleRequest $request, Perfume $perfume): RedirectResponse
    {
        $bottle = $this->stock->receiveBottle($perfume, $request->bottleData(), $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Botol ditambahkan.']);

        return to_route('admin.bottles.show', $bottle);
    }

    public function show(Bottle $bottle): Response
    {
        $bottle->load(['perfume', 'images']);
        $movements = $bottle->movements()
            ->with(['user', 'orderItem.order'])
            ->latest('id')
            ->paginate(50)
            ->through(fn (StockMovement $movement) => [
                ...$movement->only(['id', 'type', 'remaining_delta', 'reserved_delta', 'remaining_after', 'reserved_after', 'reason', 'created_at']),
                'user' => $movement->user?->name,
                'order' => $movement->orderItem?->order?->number,
            ]);

        return Inertia::render('admin/bottles/show', [
            'bottle' => BottleSummary::make($bottle),
            'perfume' => $bottle->perfume?->only(['id', 'name', 'brand']),
            'images' => $bottle->images->map(ImageSummary::make(...)),
            'movements' => $movements->items(),
            'pages' => [
                'previous' => $movements->previousPageUrl(),
                'next' => $movements->nextPageUrl(),
            ],
        ]);
    }

    public function update(Request $request, Bottle $bottle): RedirectResponse
    {
        $bottle->update($request->validate([
            'purchase_price' => ['required', 'integer', 'between:0,1000000000'],
            'batch_code' => ['nullable', 'string', 'max:60'],
            'status' => ['required', Rule::enum(BottleStatus::class)],
        ]));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Perubahan disimpan.']);

        return back();
    }

    public function adjust(AdjustBottleRequest $request, Bottle $bottle): RedirectResponse
    {
        try {
            $this->stock->adjust($bottle, $request->delta(), $request->validated('reason'), $request->user());
        } catch (StockAdjustmentException $e) {
            $orders = $e->orderNumbers === [] ? '' : ' Pesanan: '.implode(', ', $e->orderNumbers).'.';

            throw ValidationException::withMessages(['amount' => $e->getMessage().$orders]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Koreksi dicatat.']);

        return back();
    }
}
