<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AllocationStatus;
use App\Enums\OrderStatus;
use App\Exceptions\InvalidOrderTransitionException;
use App\Http\Controllers\Controller;
use App\Models\BottleAllocation;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusChange;
use App\Models\Shipment;
use App\Services\Orders\OrderStateMachine;
use App\Services\Shipping\Couriers;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    /** @return array<string, list<OrderStatus>> */
    private static function tabs(): array
    {
        return [
            'dikerjakan' => [OrderStatus::NeedsRefund, OrderStatus::Paid, OrderStatus::Poured],
            'menunggu' => [OrderStatus::AwaitingPayment],
            'dikirim' => [OrderStatus::Shipped],
            'selesai' => [OrderStatus::Completed],
            'batal' => [OrderStatus::Expired, OrderStatus::Cancelled, OrderStatus::Refunded],
            'semua' => OrderStatus::cases(),
        ];
    }

    public function index(Request $request): Response
    {
        $tabs = self::tabs();
        $search = trim($request->string('cari')->limit(100, '')->value());
        $tab = $request->string('status')->value();
        // Yang mencari nomor atau nama biasanya tidak tahu pesanannya ada di status mana.
        $tab = isset($tabs[$tab]) ? $tab : ($search === '' ? 'dikerjakan' : 'semua');
        $counts = Order::query()->toBase()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        $orders = Order::query()
            ->whereIn('status', $tabs[$tab])
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $query) => $query
                ->whereLike('number', "%{$search}%")
                ->orWhereLike('name', "%{$search}%")
                ->orWhereLike('email', "%{$search}%")))
            ->when($tab === 'dikerjakan',
                // Uang pembeli lebih dulu, lalu yang paling lama menunggu.
                fn (Builder $query) => $query->orderByRaw('status = ? desc', [OrderStatus::NeedsRefund->value])->oldest('paid_at'),
                fn (Builder $query) => $query->latest('id'))
            ->withSum('items', 'quantity')
            ->simplePaginate(25)
            ->withQueryString();

        return Inertia::render('admin/pesanan/index', [
            'orders' => $orders->through(fn (Order $order) => [
                ...$order->only(['number', 'name', 'status', 'total', 'created_at']),
                'label' => $order->status->label(),
                'decants' => (int) $order->getAttribute('items_sum_quantity'),
            ]),
            'tab' => $tab,
            'search' => $search,
            'counts' => array_map(
                fn (array $statuses) => (int) array_sum(array_map(fn (OrderStatus $status) => $counts[$status->value] ?? 0, $statuses)),
                $tabs,
            ),
        ]);
    }

    public function show(Order $order): Response
    {
        $order->load(['items.perfume', 'items.allocations.bottle', 'payment', 'shipment', 'statusChanges.user']);
        $cost = (int) $order->items->flatMap->allocations
            ->where('status', '!=', AllocationStatus::Released)
            ->sum('cost');
        $goods = $order->items_total - $order->pack_discount - $order->voucher_discount;

        return Inertia::render('admin/pesanan/show', [
            'order' => [
                ...$order->only([
                    'number', 'status', 'created_at', 'name', 'email', 'phone', 'address', 'address_note',
                    'destination_label', 'courier', 'courier_name', 'items_total', 'pack_discount', 'voucher_discount',
                    'voucher_code', 'shipping_cost', 'total', 'payment_fee', 'admin_note', 'weight',
                ]),
                'label' => $order->status->label(),
                'items' => $order->items->map(fn (OrderItem $item) => [
                    'id' => $item->id,
                    'name' => $item->perfume_name,
                    'brand' => $item->perfume->brand ?? '',
                    'color' => $item->perfume?->scene_color,
                    'size' => $item->size,
                    'quantity' => $item->quantity,
                    'pack' => $item->pack,
                    'total' => $item->unit_price * $item->quantity,
                    'poured' => $item->allocations->where('status', AllocationStatus::Poured)->count(),
                    'held' => $item->allocations->where('status', '!=', AllocationStatus::Released)->count(),
                    'bottles' => $item->allocations->where('status', '!=', AllocationStatus::Released)
                        ->map(fn (BottleAllocation $allocation) => $allocation->bottle->batch_code ?? "nomor {$allocation->bottle_id}")
                        ->unique()->values(),
                ]),
                'payment' => $order->payment?->only(['refund_amount', 'refund_reference', 'refunded_at', 'transaction_id']),
                'method' => $order->payment?->methodLabel(),
                'shipment' => $order->shipment?->only(['courier', 'tracking_number']),
                'history' => $order->statusChanges->sortByDesc('id')->values()->map(fn (OrderStatusChange $change) => [
                    'id' => $change->id,
                    'text' => $change->note ?? $change->status->label(),
                    'by' => $change->user?->name,
                    'at' => $change->created_at,
                ]),
                'profit' => in_array($order->status, OrderStatus::SOLD, true) ? [
                    'goods' => $goods,
                    'cost' => $cost,
                    'fee' => $order->payment_fee,
                    'total' => $goods - $cost - $order->payment_fee,
                ] : null,
            ],
            'couriers' => array_map(fn (array $courier) => $courier[1], Couriers::ALL),
            'midtransUrl' => config('services.midtrans.production')
                ? 'https://dashboard.midtrans.com'
                : 'https://dashboard.sandbox.midtrans.com',
        ]);
    }

    /** Resi yang salah ketik boleh diperbaiki setelah dikirim, tanpa email kedua. */
    public function ship(Request $request, Order $order, OrderStateMachine $orders): RedirectResponse
    {
        $data = $request->validate([
            'courier' => ['required', Rule::in(array_keys(Couriers::ALL))],
            'tracking_number' => ['required', 'string', 'max:60', 'regex:/^[A-Za-z0-9-]+$/'],
        ]);

        $this->guard(fn () => DB::transaction(function () use ($order, $data, $orders, $request) {
            $shipment = $order->shipment ?? (new Shipment)->forceFill(['order_id' => $order->id]);
            $shipment->forceFill([...$data, 'courier_name' => Couriers::name($data['courier'])])->save();

            if ($order->status !== OrderStatus::Shipped) {
                $orders->transition($order, OrderStatus::Shipped, $request->user(), "Dikirim, resi {$data['tracking_number']}");
            }
        }));

        return back();
    }

    /** Pesanan yang sudah dibayar tetapi tidak bisa dipenuhi, misalnya karena botolnya pecah. */
    public function needsRefund(Request $request, Order $order, OrderStateMachine $orders): RedirectResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:200']]);
        $this->guard(fn () => $orders->transition($order, OrderStatus::NeedsRefund, $request->user(), $data['reason']));

        return back();
    }

    public function refund(Request $request, Order $order, OrderStateMachine $orders): RedirectResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'integer', 'between:1,'.$order->total],
            'reference' => ['required', 'string', 'max:100'],
        ]);

        $this->guard(fn () => DB::transaction(function () use ($order, $data, $orders, $request) {
            $orders->transition($order, OrderStatus::Refunded, $request->user(), "Uang dikembalikan, referensi {$data['reference']}");
            $order->payment()->firstOrFail()->forceFill([
                'refund_amount' => $data['amount'],
                'refund_reference' => $data['reference'],
                'refunded_at' => now(),
            ])->save();
        }));

        return back();
    }

    public function note(Request $request, Order $order): RedirectResponse
    {
        $data = $request->validate(['admin_note' => ['nullable', 'string', 'max:2000']]);
        $order->forceFill($data)->save();
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Catatan disimpan.']);

        return back();
    }

    /** @param  callable(): mixed  $change */
    private function guard(callable $change): void
    {
        try {
            $change();
        } catch (InvalidOrderTransitionException) {
            throw ValidationException::withMessages(['status' => 'Status pesanan ini sudah berubah. Muat ulang halamannya.']);
        }
    }
}
