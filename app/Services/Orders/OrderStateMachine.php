<?php

namespace App\Services\Orders;

use App\Enums\OrderStatus;
use App\Enums\UserRole;
use App\Exceptions\InvalidOrderTransitionException;
use App\Mail\OrderMail;
use App\Mail\RefundNeededMail;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusChange;
use App\Models\Setting;
use App\Models\User;
use App\Models\Voucher;
use App\Models\VoucherUse;
use App\Services\Stock\StockService;
use App\Support\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

/**
 * Satu-satunya pintu perubahan status pesanan, beserta akibatnya pada stok, voucher, biaya, dan email.
 */
class OrderStateMachine
{
    public function __construct(private readonly StockService $stock) {}

    /** @throws InvalidOrderTransitionException */
    public function transition(Order $order, OrderStatus $to, ?User $actor = null, ?string $note = null): void
    {
        DB::transaction(function () use ($order, $to, $actor, $note) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if (! in_array($to, $locked->status->next(), true)) {
                throw new InvalidOrderTransitionException($locked->status, $to);
            }

            $locked->status = $to;

            match ($to) {
                OrderStatus::Paid => $this->markPaid($locked),
                OrderStatus::Shipped => $locked->shipped_at = now(),
                OrderStatus::Expired, OrderStatus::Cancelled => $this->giveBack($locked),
                OrderStatus::NeedsRefund => $this->markNeedsRefund($locked),
                default => null,
            };

            $locked->save();
            self::log($locked, $actor, $note);
            $order->setRawAttributes($locked->getAttributes(), true);

            DB::afterCommit(fn () => $this->notify($locked));
        }, 3);
    }

    public static function log(Order $order, ?User $actor = null, ?string $note = null): void
    {
        (new OrderStatusChange)->forceFill([
            'order_id' => $order->id,
            'status' => $order->status,
            'note' => $note,
            'user_id' => $actor?->id,
        ])->save();
    }

    private function markPaid(Order $order): void
    {
        $order->paid_at = now();
        $this->recordFee($order);

        // Voucher yang dilepas saat kedaluwarsa tercatat lagi, walaupun kuotanya sudah habis.
        $voucher = $order->voucher_code === null ? null : Voucher::query()->firstWhere('code', $order->voucher_code);

        if ($voucher !== null) {
            VoucherUse::query()->firstOrCreate(['order_id' => $order->id], ['voucher_id' => $voucher->id]);
        }
    }

    private function markNeedsRefund(Order $order): void
    {
        $order->paid_at ??= now();
        $this->giveBack($order);
    }

    private function giveBack(Order $order): void
    {
        $this->stock->release($order);
        $order->voucherUse()->delete();
    }

    private function recordFee(Order $order): void
    {
        /** @var array{qris: int, gopay: int, transfer: int} $fees */
        $fees = Setting::read('payment_fees');
        $order->payment_fee = match ($order->payment()->value('method')) {
            'qris' => intdiv($order->total * $fees['qris'] + 5_000, 10_000),
            'gopay' => intdiv($order->total * $fees['gopay'] + 5_000, 10_000),
            'bank_transfer', 'echannel', 'permata' => $fees['transfer'],
            default => 0,
        };

        $items = $order->items()->get()->keyBy('id');
        $shares = Money::split($order->payment_fee, $items
            ->map(fn (OrderItem $item) => $item->unit_price * $item->quantity - $item->discount)
            ->all());

        foreach ($shares as $id => $share) {
            $items->get($id)?->forceFill(['payment_fee' => $share])->save();
        }
    }

    private function notify(Order $order): void
    {
        if (in_array($order->status, [OrderStatus::Paid, OrderStatus::Shipped, OrderStatus::Refunded], true)) {
            Mail::to($order->email)->queue(new OrderMail($order, $order->status));
        }

        if ($order->status === OrderStatus::NeedsRefund) {
            foreach (User::query()->where('role', UserRole::Admin)->get() as $admin) {
                Mail::to($admin->email)->queue(new RefundNeededMail($order));
            }
        }
    }
}
