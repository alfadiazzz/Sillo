<?php

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Services\Orders\OrderExpiry;
use App\Services\Orders\OrderStateMachine;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('sillo:expire-orders', function (OrderExpiry $expiry) {
    $this->info($expiry->run().' pesanan ditutup.');
})->purpose('Menutup pesanan yang waktu bayarnya habis dan melepas stoknya');

Artisan::command('sillo:complete-orders', function (OrderStateMachine $orders) {
    $due = Order::query()->where('status', OrderStatus::Shipped)->where('shipped_at', '<=', now()->subDays(7))->get();
    $due->each(fn (Order $order) => $orders->transition($order, OrderStatus::Completed, note: 'Selesai otomatis, 7 hari setelah dikirim'));
    $this->info($due->count().' pesanan selesai.');
})->purpose('Menyelesaikan pesanan yang sudah 7 hari dikirim');

Schedule::command('sillo:expire-orders')->everyMinute()->withoutOverlapping(5);
Schedule::command('sillo:complete-orders')->hourly()->withoutOverlapping(30);
