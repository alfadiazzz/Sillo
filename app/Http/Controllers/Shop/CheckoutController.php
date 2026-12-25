<?php

namespace App\Http\Controllers\Shop;

use App\Exceptions\PaymentUnavailableException;
use App\Exceptions\ShippingUnavailableException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Shop\CheckoutRequest;
use App\Http\Resources\Shop\AddressView;
use App\Http\Resources\Shop\CartView;
use App\Models\Setting;
use App\Services\Checkout\Cart;
use App\Services\Checkout\CheckoutService;
use App\Services\Checkout\PricingService;
use App\Services\Payments\PaymentService;
use App\Services\Shipping\ShippingService;
use App\Support\Destination;
use App\Support\OrderAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    public function show(Request $request, PricingService $pricing, ShippingService $shipping): Response|RedirectResponse
    {
        $cart = Cart::of($request);
        $quote = $pricing->quote($cart);

        if ($quote->lines === [] || $quote->hasSoldOut() || $quote->voucherProblem !== null || Setting::salesClosed()) {
            return to_route('cart.show');
        }

        $cart->acknowledge($quote);
        // Pembeli yang masuk dari halaman ini kembali ke sini lagi.
        redirect()->setIntendedUrl(route('checkout.show'));

        return Inertia::render('checkout', [
            'cart' => CartView::make($quote),
            'checkoutKey' => Str::uuid()->toString(),
            'contact' => $request->user()?->only(['name', 'email']),
            'addresses' => $request->user() === null ? [] : AddressView::list($request->user(), $shipping),
        ]);
    }

    public function destinations(Request $request, ShippingService $shipping): JsonResponse
    {
        $request->validate(['q' => ['required', 'string', 'min:3', 'max:60']]);

        try {
            $results = $shipping->destinations($request->string('q')->value());
        } catch (ShippingUnavailableException) {
            return response()->json(['message' => 'Pencarian alamat sedang tidak menjawab.'], 503);
        }

        return response()->json(['results' => array_map(fn (array $destination) => [
            'label' => $destination['label'],
            'token' => Destination::seal($destination),
            'served' => $shipping->serves($destination['province']),
        ], $results)]);
    }

    public function rates(Request $request, ShippingService $shipping, PricingService $pricing): JsonResponse
    {
        $request->validate(['destination' => ['required', 'string', 'max:2000']]);
        $destination = Destination::open($request->string('destination')->value());

        if (! $shipping->serves($destination['province'])) {
            return response()->json(['message' => 'Kami belum bisa mengirim ke provinsi ini.'], 422);
        }

        try {
            $weight = $shipping->weigh($pricing->quote(Cart::of($request)));

            return response()->json(['rates' => $shipping->rates($destination['id'], $weight)]);
        } catch (ShippingUnavailableException $e) {
            Log::warning($e->getMessage());

            return response()->json(['message' => 'Layanan pengecek ongkir sedang tidak menjawab.'], 503);
        }
    }

    public function store(CheckoutRequest $request, CheckoutService $checkout, PaymentService $payments): RedirectResponse
    {
        $order = $checkout->place(Cart::of($request), $request->checkoutData());
        Cart::of($request)->clear();
        OrderAccess::grant($request, $order);

        try {
            $payments->open($order);
        } catch (PaymentUnavailableException $e) {
            // Pesanannya sudah aman. Halaman pesanan mencoba membuka pembayaran lagi saat tombolnya ditekan.
            Log::error($e->getMessage(), ['order' => $order->number]);
        }

        return to_route('orders.show', $order);
    }
}
