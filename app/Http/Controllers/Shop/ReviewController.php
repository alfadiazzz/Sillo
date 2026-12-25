<?php

namespace App\Http\Controllers\Shop;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Perfume;
use App\Models\Review;
use App\Support\OrderAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function create(Request $request, Order $order, Perfume $perfume): Response|RedirectResponse
    {
        if (! $this->canReview($request, $order, $perfume)) {
            return to_route('orders.show', $order);
        }

        return Inertia::render('ulasan', [
            'order' => $order->only(['number', 'created_at']),
            'perfume' => [
                ...$perfume->only(['slug', 'name', 'brand']),
                'color' => $perfume->scene_color,
                'sizes' => $order->items->where('perfume_id', $perfume->id)->pluck('size')->unique()->sort()->values(),
            ],
            'name' => $this->firstName($order),
        ]);
    }

    public function store(Request $request, Order $order, Perfume $perfume): RedirectResponse
    {
        $allowed = $this->canReview($request, $order, $perfume);
        $data = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'body' => ['required', 'string', 'min:10', 'max:2000'],
        ], ['rating.required' => 'Pilih angka 1 sampai 5 dulu.'], ['body' => 'cerita']);

        if ($allowed) {
            // Klik ganda tidak membuat ulasan kedua.
            Review::query()->createOrFirst(
                ['order_id' => $order->id, 'perfume_id' => $perfume->id],
                [...$data, 'name' => $this->firstName($order)],
            );
            Inertia::flash('toast', ['type' => 'success', 'message' => 'Terima kasih. Ulasanmu tampil setelah kami periksa.']);
        }

        return to_route('orders.show', $order);
    }

    private function canReview(Request $request, Order $order, Perfume $perfume): bool
    {
        OrderAccess::check($request, $order);
        abort_unless($order->items->contains('perfume_id', $perfume->id), 404);

        return $order->status === OrderStatus::Completed && in_array($perfume->slug, array_column($order->unreviewed(), 'slug'), true);
    }

    /** Nama lengkap penerima tidak ikut terbuka di toko. */
    private function firstName(Order $order): string
    {
        return Str::before(trim($order->name), ' ');
    }
}
