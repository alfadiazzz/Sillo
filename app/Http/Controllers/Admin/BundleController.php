<?php

namespace App\Http\Controllers\Admin;

use App\Enums\DecantSize;
use App\Http\Controllers\Controller;
use App\Models\Bundle;
use App\Models\Perfume;
use App\Models\Setting;
use App\Services\Checkout\Cart;
use App\Services\Stock\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class BundleController extends Controller
{
    public function index(StockService $stock): Response
    {
        $bundles = Bundle::query()->with('perfumes')->latest('id')->get();
        $perfumes = Perfume::query()->orderBy('name')->get(['id', 'name', 'is_visible']);
        $available = $stock->availability($perfumes->modelKeys());

        return Inertia::render('admin/paket-coba', [
            'bundles' => $bundles->map(fn (Bundle $bundle) => [
                ...$bundle->only(['id', 'name', 'is_visible']),
                'perfumes' => $bundle->perfumes->map(fn (Perfume $perfume) => [
                    ...$perfume->only(['id', 'name']),
                    'buyable' => $perfume->is_visible && $available[$perfume->id][DecantSize::Ml2->value] > 0,
                ]),
            ]),
            'perfumes' => $perfumes->map->only(['id', 'name']),
            'discount' => (int) Setting::read('pack_discount'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->save($request, new Bundle);

        return back();
    }

    public function update(Request $request, Bundle $bundle): RedirectResponse
    {
        $this->save($request, $bundle);

        return back();
    }

    public function destroy(Bundle $bundle): RedirectResponse
    {
        $bundle->delete();

        return back();
    }

    public function discount(Request $request): RedirectResponse
    {
        $data = $request->validate(['discount' => ['required', 'integer', 'between:0,90']]);
        Setting::put('pack_discount', (int) $data['discount']);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Diskon paket disimpan.']);

        return back();
    }

    private function save(Request $request, Bundle $bundle): void
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'perfumes' => ['required', 'array', 'size:'.Cart::PACK_SIZE],
            'perfumes.*' => ['required', 'integer', 'distinct', 'exists:perfumes,id'],
            'is_visible' => ['required', 'boolean'],
        ], [
            'perfumes.*.distinct' => 'Pilih lima parfum yang berbeda.',
            'perfumes.*.required' => 'Pilih lima parfum.',
        ]);

        DB::transaction(function () use ($bundle, $data) {
            $bundle->fill($data)->save();
            // Dipasang ulang supaya urutannya mengikuti pilihan terakhir.
            $bundle->perfumes()->detach();
            $bundle->perfumes()->attach($data['perfumes']);
        });
    }
}
