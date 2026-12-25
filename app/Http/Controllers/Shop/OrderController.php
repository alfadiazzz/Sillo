<?php

namespace App\Http\Controllers\Shop;

use App\Enums\OrderStatus;
use App\Exceptions\InvalidOrderTransitionException;
use App\Exceptions\PaymentUnavailableException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Shop\OrderView;
use App\Models\Order;
use App\Models\Setting;
use App\Services\Checkout\Cart;
use App\Services\Orders\OrderStateMachine;
use App\Services\Payments\PaymentGateway;
use App\Services\Payments\PaymentService;
use App\Services\Shipping\ShippingService;
use App\Support\OrderAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function show(Request $request, Order $order, ShippingService $shipping): Response
    {
        OrderAccess::check($request, $order);

        return Inertia::render('pesanan', [
            'order' => OrderView::make($order),
            'contact' => Setting::read('contact'),
            'tracking' => $order->status === OrderStatus::Shipped
                ? Inertia::defer(fn () => $shipping->track($order))
                : null,
        ]);
    }

    /** Tautan bertanda tangan dari email. */
    public function open(Request $request, Order $order): RedirectResponse
    {
        OrderAccess::grant($request, $order);

        return to_route('orders.show', $order);
    }

    public function pay(Request $request, Order $order, PaymentService $payments, PaymentGateway $gateway): JsonResponse
    {
        OrderAccess::check($request, $order);

        if ($order->status !== OrderStatus::AwaitingPayment || $order->expires_at?->isPast()) {
            return response()->json(['message' => 'Pesanan ini tidak lagi menunggu pembayaran. Muat ulang halamannya.'], 409);
        }

        try {
            $payment = $payments->open($order);
        } catch (PaymentUnavailableException $e) {
            Log::error($e->getMessage(), ['order' => $order->number]);

            return response()->json(['message' => 'Pembayaran belum bisa dibuka. Pesananmu aman, coba lagi sebentar lagi.'], 503);
        }

        return response()->json([
            'token' => $payment->token,
            'url' => $payment->redirect_url,
            'script' => $gateway->script(),
        ]);
    }

    /** Untuk pembeli yang sudah membayar tetapi halamannya belum berubah. */
    public function check(Request $request, Order $order, PaymentService $payments): RedirectResponse
    {
        OrderAccess::check($request, $order);
        $this->sync($order, $payments);

        return back();
    }

    public function cancel(Request $request, Order $order, PaymentService $payments, OrderStateMachine $orders): RedirectResponse
    {
        OrderAccess::check($request, $order);

        if ($this->sync($order, $payments)) {
            $this->move($orders, $order, OrderStatus::Cancelled, $request, 'Dibatalkan pembeli');
        }

        return back();
    }

    public function complete(Request $request, Order $order, OrderStateMachine $orders): RedirectResponse
    {
        OrderAccess::check($request, $order);
        $this->move($orders, $order, OrderStatus::Completed, $request, 'Diterima pembeli');

        return back();
    }

    /** Isi pesanan lama masuk lagi ke keranjang. Harga dan stoknya diperiksa di halaman keranjang. */
    public function reorder(Request $request, Order $order): RedirectResponse
    {
        OrderAccess::check($request, $order);
        $cart = Cart::of($request);

        foreach ($order->items as $item) {
            $cart->add($item->perfume_id, $item->size, $item->quantity, $item->unit_price);
        }

        return to_route('cart.show');
    }

    public function lookup(): Response
    {
        return Inertia::render('lacak');
    }

    public function track(Request $request): RedirectResponse
    {
        $request->validate(['number' => ['required', 'string', 'max:32'], 'email' => ['required', 'email', 'max:255']]);
        $order = Order::query()
            ->where('number', Str::upper(trim($request->string('number')->value())))
            ->where('email', Str::lower(trim($request->string('email')->value())))
            ->first();

        if ($order === null) {
            return back()->withErrors(['order' => 'Nomor pesanan dan emailnya tidak cocok. Periksa lagi keduanya.']);
        }

        OrderAccess::grant($request, $order);

        return to_route('orders.show', $order);
    }

    private function sync(Order $order, PaymentService $payments): bool
    {
        try {
            $payments->sync($order);
            $order->refresh();

            return true;
        } catch (PaymentUnavailableException) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Midtrans sedang tidak menjawab. Coba lagi sebentar lagi.']);

            return false;
        }
    }

    private function move(OrderStateMachine $orders, Order $order, OrderStatus $to, Request $request, string $note): void
    {
        try {
            $orders->transition($order, $to, $request->user(), $note);
        } catch (InvalidOrderTransitionException) {
            Inertia::flash('toast', ['type' => 'info', 'message' => 'Status pesanan ini sudah berubah.']);
        }
    }
}
