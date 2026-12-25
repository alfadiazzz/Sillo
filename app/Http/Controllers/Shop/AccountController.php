<?php

namespace App\Http\Controllers\Shop;

use App\Enums\OrderStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\Shop\PerfumeCard;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Perfume;
use App\Services\Stock\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Semua halaman di sini hanya untuk akun yang emailnya sudah terverifikasi. */
class AccountController extends Controller
{
    public function orders(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user->role === UserRole::Admin) {
            return to_route('admin.index');
        }

        // Pesanan tanpa akun ikut masuk. Aman karena emailnya sudah terbukti milik orang ini.
        Order::query()->whereNull('user_id')->where('email', $user->email)->update(['user_id' => $user->id]);

        return Inertia::render('dashboard', [
            'orders' => $user->orders()->latest('id')->with(['items.perfume', 'reviews'])->simplePaginate(15)
                ->through(fn (Order $order) => [
                    ...$order->only(['number', 'status', 'total', 'created_at']),
                    'statusLabel' => $order->status->label(),
                    'perfumes' => $order->items->unique('perfume_id')->values()->map(fn (OrderItem $item) => [
                        'id' => $item->perfume_id,
                        'name' => $item->perfume_name,
                        'brand' => $item->perfume->brand ?? '',
                        'color' => $item->perfume?->scene_color,
                    ]),
                    'review' => $order->status === OrderStatus::Completed ? ($order->unreviewed()[0]['slug'] ?? null) : null,
                ]),
        ]);
    }

    public function wishlist(Request $request, StockService $stock): Response
    {
        $perfumes = $request->user()->wishlist()->where('is_visible', true)->with('prices')->latest('wishlists.id')->get();
        $available = $stock->availability($perfumes->modelKeys());

        return Inertia::render('akun/wishlist', [
            'perfumes' => $perfumes->map(fn (Perfume $perfume) => PerfumeCard::make($perfume, $available[$perfume->id])),
        ]);
    }

    public function save(Request $request, Perfume $perfume): RedirectResponse
    {
        abort_unless($perfume->is_visible, 404);
        $request->user()->wishlist()->syncWithoutDetaching([$perfume->id]);

        return back();
    }

    public function unsave(Request $request, Perfume $perfume): RedirectResponse
    {
        $request->user()->wishlist()->detach($perfume->id);

        return back();
    }
}
