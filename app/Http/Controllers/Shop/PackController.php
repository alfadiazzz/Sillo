<?php

namespace App\Http\Controllers\Shop;

use App\Enums\DecantSize;
use App\Http\Controllers\Controller;
use App\Models\Bundle;
use App\Models\Perfume;
use App\Models\Setting;
use App\Services\Checkout\Cart;
use App\Services\Checkout\PricingService;
use App\Services\Stock\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PackController extends Controller
{
    private const SIZE = DecantSize::Ml2->value;

    public function show(StockService $stock): Response
    {
        $perfumes = Perfume::query()
            ->where('is_visible', true)
            ->whereHas('prices', fn ($prices) => $prices->where('size', self::SIZE))
            ->with('prices')->orderByDesc('id')->get();
        $available = $stock->availability($perfumes->modelKeys());
        $cards = $perfumes->map(fn (Perfume $perfume) => [
            ...$perfume->only(['id', 'slug', 'name', 'brand']),
            'color' => $perfume->scene_color,
            'price' => $perfume->prices->firstWhere('size', self::SIZE)?->price,
            'soldOut' => $available[$perfume->id][self::SIZE] === 0,
        ])->sortBy('soldOut')->values();
        $buyable = $cards->where('soldOut', false)->pluck('id');

        return Inertia::render('paket-coba', [
            'perfumes' => $cards,
            // Paket yang salah satu isinya habis tidak ditawarkan, karena paket hanya dijual utuh.
            'bundles' => Bundle::query()->where('is_visible', true)->with('perfumes')->latest('id')->get()
                ->map(fn (Bundle $bundle) => [
                    ...$bundle->only(['id', 'name']),
                    'perfumes' => $bundle->perfumes->modelKeys(),
                    'names' => $bundle->perfumes->pluck('name'),
                ])
                ->filter(fn (array $bundle) => count($bundle['perfumes']) === Cart::PACK_SIZE
                    && $buyable->intersect($bundle['perfumes'])->count() === Cart::PACK_SIZE)
                ->values(),
            'discount' => (int) Setting::read('pack_discount'),
        ]);
    }

    public function store(Request $request, StockService $stock): RedirectResponse
    {
        $data = $request->validate([
            'perfumes' => ['required', 'array', 'size:'.Cart::PACK_SIZE],
            'perfumes.*' => ['required', 'integer', 'distinct'],
        ]);
        $ids = array_map(intval(...), array_values($data['perfumes']));
        $perfumes = Perfume::query()->whereKey($ids)->where('is_visible', true)->with('prices')->get();
        $prices = $perfumes->map(fn (Perfume $perfume) => $perfume->prices->firstWhere('size', self::SIZE)?->price)->filter();
        $available = $stock->availability($ids);

        if ($prices->count() < Cart::PACK_SIZE || in_array(0, array_column($available, self::SIZE), true)) {
            throw ValidationException::withMessages(['pack' => 'Salah satu parfum baru saja habis. Pilih penggantinya.']);
        }

        // Nama susunan Sillo hanya dipakai kalau isinya memang sama.
        $bundle = Bundle::query()->where('is_visible', true)->with('perfumes')->get()
            ->first(fn (Bundle $bundle) => collect($ids)->diff($bundle->perfumes->modelKeys())->isEmpty());
        $subtotal = (int) $prices->sum();

        if (! Cart::of($request)->addPack($ids, $bundle?->name, $subtotal - PricingService::packDiscount($subtotal))) {
            throw ValidationException::withMessages(['pack' => 'Keranjangmu sudah berisi banyak paket. Selesaikan pesanan ini dulu.']);
        }

        return to_route('cart.show');
    }
}
