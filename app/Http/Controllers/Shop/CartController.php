<?php

namespace App\Http\Controllers\Shop;

use App\Enums\DecantSize;
use App\Http\Controllers\Controller;
use App\Http\Resources\Shop\CartView;
use App\Models\Perfume;
use App\Models\Voucher;
use App\Services\Checkout\Cart;
use App\Services\Checkout\PricingService;
use App\Services\Stock\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CartController extends Controller
{
    public function show(Request $request, PricingService $pricing): Response
    {
        return Inertia::render('keranjang', ['cart' => CartView::make($pricing->quote(Cart::of($request)))]);
    }

    public function store(Request $request, StockService $stock): RedirectResponse
    {
        $data = $request->validate([
            'perfume' => ['required', 'integer'],
            'size' => ['required', Rule::enum(DecantSize::class)],
            'quantity' => ['required', 'integer', 'between:1,'.Cart::MAX_QUANTITY],
        ]);
        $perfume = Perfume::query()->where('is_visible', true)->with('prices')->findOrFail((int) $data['perfume']);
        $size = (int) $data['size'];
        $price = $perfume->prices->firstWhere('size', $size)?->price;
        $cart = Cart::of($request);
        $available = $stock->availableDecants($perfume->id, $size);
        $inCart = $cart->lines["{$perfume->id}-{$size}"]['quantity'] ?? 0;

        if ($price === null || $available === 0) {
            throw ValidationException::withMessages(['quantity' => 'Ukuran ini sudah habis.']);
        }

        if ($inCart + $data['quantity'] > min($available, Cart::MAX_QUANTITY)) {
            throw ValidationException::withMessages(['quantity' => $inCart > 0
                ? "Di keranjangmu sudah ada {$inCart}, dan stoknya cukup untuk {$available}."
                : "Stoknya hanya cukup untuk {$available} decant."]);
        }

        if (! $cart->add($perfume->id, $size, (int) $data['quantity'], $price)) {
            throw ValidationException::withMessages(['quantity' => 'Keranjangmu sudah penuh. Selesaikan pesanan ini dulu.']);
        }

        return back();
    }

    /** Hasil kuis dalam ukuran 2 ml. Yang sudah ada di keranjang tidak ditambah lagi. */
    public function storeSamples(Request $request, StockService $stock): RedirectResponse
    {
        $data = $request->validate([
            'perfumes' => ['required', 'array', 'max:5'],
            'perfumes.*' => ['integer', 'distinct'],
        ]);
        $size = DecantSize::Ml2->value;
        $cart = Cart::of($request);
        $perfumes = Perfume::query()->where('is_visible', true)->whereKey($data['perfumes'])->with('prices')->get();
        $available = $stock->availability($perfumes->modelKeys());

        foreach ($perfumes as $perfume) {
            $price = $perfume->prices->firstWhere('size', $size)?->price;

            if ($price !== null && $available[$perfume->id][$size] > 0 && ! isset($cart->lines["{$perfume->id}-{$size}"])
                && ! $cart->add($perfume->id, $size, 1, $price)) {
                throw ValidationException::withMessages(['cart' => 'Keranjangmu sudah penuh. Selesaikan pesanan ini dulu.']);
            }
        }

        return to_route('cart.show');
    }

    public function update(Request $request, string $key): RedirectResponse
    {
        $data = $request->validate(['quantity' => ['required', 'integer', 'between:1,'.Cart::MAX_QUANTITY]]);
        Cart::of($request)->setQuantity($key, (int) $data['quantity']);

        return back();
    }

    public function destroy(Request $request, string $key): RedirectResponse
    {
        Cart::of($request)->remove($key);

        return back();
    }

    public function applyVoucher(Request $request, PricingService $pricing): RedirectResponse
    {
        $request->validate(['code' => ['required', 'string', 'max:30']]);
        $code = Str::upper(trim($request->string('code')->value()));
        $quote = $pricing->quote(Cart::of($request));
        $problem = Voucher::query()->firstWhere('code', $code)?->problem($quote->itemsTotal - $quote->packDiscount);

        if ($problem !== null || Voucher::query()->where('code', $code)->doesntExist()) {
            throw ValidationException::withMessages(['code' => $problem ?? 'Kode voucher ini tidak ada.']);
        }

        Cart::of($request)->setVoucher($code);

        return back();
    }

    public function removeVoucher(Request $request): RedirectResponse
    {
        Cart::of($request)->setVoucher(null);

        return back();
    }
}
