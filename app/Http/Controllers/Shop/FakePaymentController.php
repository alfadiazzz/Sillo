<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\Payments\FakePaymentGateway;
use App\Services\Payments\PaymentGateway;
use App\Services\Payments\PaymentService;
use App\Support\OrderAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman pembayaran tiruan. Rutenya hanya ada di komputer lokal dan tes, selama kunci Midtrans kosong.
 */
class FakePaymentController extends Controller
{
    public function show(Request $request, Order $order): Response
    {
        OrderAccess::check($request, $order);

        return Inertia::render('bayar-tiruan', [
            'number' => $order->number,
            'total' => $order->total,
            'action' => route('fake-payment.store', $order),
            'back' => route('orders.show', $order),
        ]);
    }

    public function store(Request $request, Order $order, PaymentGateway $gateway, PaymentService $payments): RedirectResponse
    {
        OrderAccess::check($request, $order);
        abort_unless($gateway instanceof FakePaymentGateway, 404);
        $data = $request->validate([
            'method' => ['required', Rule::in(['qris', 'gopay', 'bank_transfer'])],
            'status' => ['required', Rule::in(['settlement', 'deny'])],
        ]);
        $payments->handle($gateway->notification($order, $data['status'], $data['method']));

        return to_route('orders.show', $order);
    }
}
