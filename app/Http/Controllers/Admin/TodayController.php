<?php

namespace App\Http\Controllers\Admin;

use App\Enums\BottleStatus;
use App\Enums\OrderStatus;
use App\Enums\ReviewStatus;
use App\Http\Controllers\Controller;
use App\Models\Bottle;
use App\Models\Order;
use App\Models\PaymentNotification;
use App\Models\Review;
use App\Models\Setting;
use App\Services\Orders\PourService;
use Inertia\Inertia;
use Inertia\Response;

class TodayController extends Controller
{
    /** Botol dianggap hampir habis kalau sisanya paling banyak seperempat isi awal. */
    private const LOW_DIVISOR = 4;

    public function __invoke(): Response
    {
        $paid = Order::query()->where('status', OrderStatus::Paid);

        return Inertia::render('admin/hari-ini', [
            'refunds' => Order::query()->where('status', OrderStatus::NeedsRefund)->oldest('paid_at')->get()
                ->map(fn (Order $order) => [
                    'number' => $order->number,
                    'total' => $order->total,
                    'reason' => $order->statusChanges()->where('status', OrderStatus::NeedsRefund)->latest('id')->value('note'),
                ]),
            'problems' => PaymentNotification::query()
                ->whereNotNull('problem')
                ->whereHas('order', fn ($order) => $order->whereIn('status', [OrderStatus::AwaitingPayment, OrderStatus::Expired]))
                ->with('order:id,number')->latest('id')->get()
                ->map(fn (PaymentNotification $notification) => [
                    'number' => $notification->order?->number,
                    'problem' => $notification->problem,
                ]),
            'pour' => [
                'decants' => PourService::waiting()->count(),
                'orders' => $paid->count(),
                'since' => $paid->oldest('paid_at')->first()?->paid_at,
            ],
            'ship' => Order::query()->where('status', OrderStatus::Poured)->count(),
            'reviews' => Review::query()->where('status', ReviewStatus::Waiting)->count(),
            'low' => Bottle::query()
                ->where('status', BottleStatus::Active)
                ->where('remaining', '>', 0)
                ->whereRaw('remaining * ? <= initial_volume', [self::LOW_DIVISOR])
                ->with('perfume:id,name')->orderBy('remaining')->limit(6)->get()
                ->map(fn (Bottle $bottle) => [
                    ...$bottle->only(['id', 'initial_volume', 'remaining']),
                    'name' => $bottle->perfume->name ?? '',
                    'decants' => intdiv($bottle->free, 50 + Setting::shrinkage()),
                ]),
            'hasExampleValues' => (bool) Setting::read('has_example_values'),
        ]);
    }
}
