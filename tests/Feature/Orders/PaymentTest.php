<?php

namespace Tests\Feature\Orders;

use App\Enums\OrderStatus;
use App\Exceptions\InvalidOrderTransitionException;
use App\Exceptions\PaymentUnavailableException;
use App\Mail\OrderMail;
use App\Mail\RefundNeededMail;
use App\Models\Bottle;
use App\Models\Order;
use App\Models\PaymentNotification;
use App\Models\User;
use App\Services\Orders\OrderExpiry;
use App\Services\Orders\OrderStateMachine;
use App\Services\Payments\MidtransGateway;
use App\Services\Payments\PaymentGateway;
use App\Services\Payments\Signature;
use App\Services\Stock\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Mockery;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use PlacesOrders;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    private function expire(Order $order): void
    {
        $this->travelTo($order->expires_at?->addSecond());
        app(OrderExpiry::class)->run();
        $this->assertSame(OrderStatus::Expired, $order->refresh()->status);
    }

    public function test_the_same_notification_three_times_changes_the_order_once(): void
    {
        $order = $this->placeOrder();

        foreach (range(1, 3) as $ignored) {
            $this->notifyPayment($order)->assertOk();
        }

        $this->assertSame(OrderStatus::Paid, $order->refresh()->status);
        $this->assertSame(1, $order->statusChanges()->where('status', OrderStatus::Paid)->count());
        $this->assertSame(1, PaymentNotification::count());
        Mail::assertQueued(OrderMail::class, 2); // dibuat dan dibayar
        // QRIS 0,7% dari 68.000.
        $this->assertSame([476, 476], [$order->payment_fee, (int) $order->items()->sum('payment_fee')]);
    }

    public function test_a_wrong_signature_is_refused(): void
    {
        $order = $this->placeOrder();
        $payload = $this->gateway()->notification($order, 'settlement');

        $this->postJson('/midtrans/notifikasi', [...$payload, 'signature_key' => str_repeat('0', 128)])->assertForbidden();
        $this->postJson('/midtrans/notifikasi', [...$payload, 'gross_amount' => '1.00'])->assertForbidden();
        $this->postJson('/midtrans/notifikasi', [...$payload, 'signature_key' => ['x']])->assertForbidden();
        $this->postJson('/midtrans/notifikasi', [])->assertForbidden();

        $this->assertSame([OrderStatus::AwaitingPayment, 0], [$order->refresh()->status, PaymentNotification::count()]);
    }

    public function test_late_pending_and_deny_do_not_undo_a_payment(): void
    {
        $order = $this->placeOrder();

        $this->notifyPayment($order, 'deny')->assertOk();
        $this->assertSame(OrderStatus::AwaitingPayment, $order->refresh()->status);
        $this->notifyPayment($order)->assertOk();
        $this->notifyPayment($order, 'pending')->assertOk();
        $this->notifyPayment($order, 'expire')->assertOk();

        $this->assertSame([OrderStatus::Paid, 'settlement'], [$order->refresh()->status, $order->payment?->status]);
    }

    public function test_a_wrong_amount_is_recorded_but_not_accepted(): void
    {
        $order = $this->placeOrder();

        $this->notifyPayment($order, amount: 1_000)->assertOk();

        $this->assertSame(OrderStatus::AwaitingPayment, $order->refresh()->status);
        $this->assertNotNull(PaymentNotification::sole()->problem);
    }

    public function test_unpaid_orders_release_their_stock_after_an_hour(): void
    {
        $order = $this->placeOrder();
        $this->travelTo($order->expires_at?->subSecond());
        $this->artisan('sillo:expire-orders')->assertSuccessful();
        $this->assertSame([OrderStatus::AwaitingPayment, 53], [$order->refresh()->status, Bottle::sole()->reserved]);

        $this->expire($order);
        $this->assertSame(0, Bottle::sole()->reserved);
    }

    public function test_a_payment_whose_notification_got_lost_is_found_before_expiring(): void
    {
        $order = $this->placeOrder();
        $this->gateway()->statuses[$order->number] = $this->gateway()->notification($order, 'settlement');
        $this->travelTo($order->expires_at?->addSecond());

        app(OrderExpiry::class)->run();

        $this->assertSame([OrderStatus::Paid, 53], [$order->refresh()->status, Bottle::sole()->reserved]);
    }

    public function test_an_unreachable_gateway_delays_expiry_for_a_while_only(): void
    {
        $order = $this->placeOrder();
        $gateway = Mockery::mock(PaymentGateway::class);
        $gateway->shouldReceive('status')->andThrow(new PaymentUnavailableException('mati'));
        $this->app->instance(PaymentGateway::class, $gateway);

        $this->travelTo($order->expires_at?->addMinutes(9));
        $this->assertSame(0, app(OrderExpiry::class)->run());
        $this->travelTo($order->expires_at?->addMinutes(11));
        $this->assertSame(1, app(OrderExpiry::class)->run());
    }

    public function test_a_late_payment_takes_the_stock_again_when_it_is_still_there(): void
    {
        $order = $this->placeOrder();
        $this->expire($order);

        $this->notifyPayment($order)->assertOk();

        $this->assertSame([OrderStatus::Paid, 53], [$order->refresh()->status, Bottle::sole()->reserved]);
    }

    public function test_a_late_payment_without_stock_needs_a_refund(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->placeOrder(remaining: 53);
        $this->expire($order);
        app(StockService::class)->adjust(Bottle::sole(), -10, 'Tumpah', $admin);

        $this->notifyPayment($order)->assertOk();

        $this->assertSame([OrderStatus::NeedsRefund, 0], [$order->refresh()->status, Bottle::sole()->reserved]);
        Mail::assertQueued(RefundNeededMail::class, fn (RefundNeededMail $mail) => $mail->hasTo($admin->email));
    }

    public function test_money_for_a_cancelled_order_is_not_lost(): void
    {
        $order = $this->placeOrder();
        $this->post("/pesanan/{$order->number}/batal");

        $this->notifyPayment($order)->assertOk();

        $this->assertSame([OrderStatus::NeedsRefund, 0], [$order->refresh()->status, Bottle::sole()->reserved]);
    }

    public function test_unknown_orders_are_answered_without_effect(): void
    {
        $order = $this->placeOrder();
        $payload = $this->gateway()->notification((new Order)->forceFill(['number' => 'SLO-XXXX-XXXX', 'total' => 1, 'id' => 0]), 'settlement');

        $this->postJson('/midtrans/notifikasi', $payload)->assertOk();

        $this->assertSame(OrderStatus::AwaitingPayment, $order->refresh()->status);
    }

    public function test_only_allowed_transitions_pass(): void
    {
        $allowed = [
            'menunggu_bayar' => ['dibayar', 'kedaluwarsa', 'dibatalkan'],
            'dibayar' => ['dituang', 'perlu_refund'],
            'dituang' => ['dikirim', 'perlu_refund'],
            'dikirim' => ['selesai', 'perlu_refund'],
            'selesai' => [],
            'kedaluwarsa' => ['dibayar', 'perlu_refund'],
            'dibatalkan' => ['perlu_refund'],
            'perlu_refund' => ['direfund'],
            'direfund' => [],
        ];

        foreach (OrderStatus::cases() as $from) {
            $this->assertSame($allowed[$from->value], array_column($from->next(), 'value'));
        }

        $order = Order::factory()->create();
        $this->expectException(InvalidOrderTransitionException::class);
        app(OrderStateMachine::class)->transition($order, OrderStatus::Shipped);
    }

    public function test_guests_track_with_number_and_email_or_the_link_from_the_email(): void
    {
        $order = $this->placeOrder();
        $this->flushSession();
        $this->get("/pesanan/{$order->number}")->assertNotFound();
        $this->post('/lacak', ['number' => $order->number, 'email' => 'lain@example.com'])->assertSessionHasErrors('order');
        $this->get("/pesanan/{$order->number}/buka")->assertForbidden();

        $this->post('/lacak', ['number' => strtolower($order->number), 'email' => 'PEMBELI@example.com'])
            ->assertRedirect("/pesanan/{$order->number}");
        $this->get("/pesanan/{$order->number}")->assertOk();

        $this->flushSession();
        $this->get(URL::signedRoute('orders.open', $order))->assertRedirect("/pesanan/{$order->number}");
        $this->get("/pesanan/{$order->number}")->assertOk();
    }

    public function test_the_order_emails_can_be_read(): void
    {
        $order = $this->placeOrder();

        foreach ([OrderStatus::AwaitingPayment, OrderStatus::Paid, OrderStatus::Refunded] as $kind) {
            $mail = new OrderMail($order, $kind);
            $mail->assertSeeInHtml($order->number)->assertSeeInHtml('Rp68.000')->assertSeeInText('Rp68.000');
        }
    }

    public function test_midtrans_receives_the_server_total_and_the_hold_time(): void
    {
        $order = $this->placeOrder();
        Http::fake([
            'app.sandbox.midtrans.com/*' => Http::response(['token' => 'abc', 'redirect_url' => 'https://example.com'], 201),
            'api.sandbox.midtrans.com/*' => Http::response(['status_code' => '404', 'status_message' => 'tidak ada']),
        ]);
        $gateway = new MidtransGateway('kunci-server', 'kunci-klien', 'kunci-tanda-tangan', false);

        $this->assertSame(['token' => 'abc', 'redirect_url' => 'https://example.com'], $gateway->open($order));
        $this->assertNull($gateway->status($order));
        Http::assertSent(fn (Request $request) => $request->hasHeader('Authorization', 'Basic '.base64_encode('kunci-server:'))
            && ($request->data()['transaction_details'] ?? null) === ['order_id' => $order->number, 'gross_amount' => 68_000]
            && $request['expiry']['duration'] === 60
            && $request['expiry']['start_time'] === $order->created_at->timezone('Asia/Jakarta')->format('Y-m-d H:i:s').' +0700');

    }

    public function test_midtrans_signs_with_its_own_key_instead_of_the_server_key(): void
    {
        $order = $this->placeOrder();
        config(['services.midtrans' => [
            'server_key' => 'kunci-server',
            'client_key' => 'kunci-klien',
            'signature_key' => 'kunci-tanda-tangan',
            'production' => false,
        ]]);
        $this->app->forgetInstance(PaymentGateway::class);
        $payload = [
            'order_id' => $order->number,
            'transaction_id' => 'uji',
            'transaction_status' => 'settlement',
            'status_code' => '200',
            'gross_amount' => $order->total.'.00',
            'payment_type' => 'qris',
        ];

        $this->postJson('/midtrans/notifikasi', [...$payload, 'signature_key' => Signature::make($payload, 'kunci-server')])->assertForbidden();
        $this->assertSame(OrderStatus::AwaitingPayment, $order->refresh()->status);

        $signature = hash('sha512', "{$order->number}200{$order->total}.00kunci-tanda-tangan");
        $this->postJson('/midtrans/notifikasi', [...$payload, 'signature_key' => $signature])->assertOk();
        $this->assertSame(OrderStatus::Paid, $order->refresh()->status);
    }

    public function test_a_missing_signature_key_is_reported_instead_of_rejecting_every_payment(): void
    {
        config(['services.midtrans.server_key' => 'kunci-server', 'services.midtrans.client_key' => 'kunci-klien', 'services.midtrans.signature_key' => '']);
        $this->app->forgetInstance(PaymentGateway::class);

        $this->expectExceptionMessage('MIDTRANS_SIGNATURE_KEY belum diisi di .env.');
        app(PaymentGateway::class);
    }
}
