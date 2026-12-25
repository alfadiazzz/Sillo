<?php

namespace Tests\Feature\Orders;

use App\Enums\OrderStatus;
use App\Http\Controllers\Admin\ReportController;
use App\Mail\OrderMail;
use App\Models\Bottle;
use App\Models\Bundle;
use App\Models\Order;
use App\Models\PerfumePrice;
use App\Models\Setting;
use App\Models\User;
use App\Models\Voucher;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FulfilmentTest extends TestCase
{
    use PlacesOrders;
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->admin = User::factory()->admin()->create();
    }

    private function paidOrder(int $quantity = 1): Order
    {
        $order = $this->placeOrder(quantity: $quantity);
        $this->notifyPayment($order)->assertOk();

        return $order->refresh();
    }

    public function test_an_order_goes_from_paid_to_completed(): void
    {
        $order = $this->paidOrder(2);
        $this->actingAs($this->admin);
        $this->get('/admin')->assertInertia(fn (Assert $page) => $page->where('pour.decants', 2)->where('adminCounts.orders', 1));
        $this->get('/admin/daftar-tuang')->assertInertia(fn (Assert $page) => $page->where('waiting', 2)->has('bottles.0.decants', 2));

        [$first, $second] = $order->allocations()->pluck('bottle_allocations.id');
        $this->post("/admin/daftar-tuang/{$first}");
        $this->post("/admin/daftar-tuang/{$first}");
        $this->assertSame([447, 53, OrderStatus::Paid], [Bottle::sole()->remaining, Bottle::sole()->reserved, $order->refresh()->status]);

        $this->post("/admin/pesanan/{$order->number}/kirim", ['courier' => 'jne:REG', 'tracking_number' => 'ABC123'])->assertSessionHasErrors('status');
        $this->assertNull($order->refresh()->shipment);

        $this->post("/admin/daftar-tuang/{$second}");
        $this->assertSame([394, 0, OrderStatus::Poured], [Bottle::sole()->remaining, Bottle::sole()->reserved, $order->refresh()->status]);

        $this->post("/admin/pesanan/{$order->number}/kirim", ['courier' => 'jne:REG', 'tracking_number' => 'ABC123'])->assertSessionHasNoErrors();
        $this->post("/admin/pesanan/{$order->number}/kirim", ['courier' => 'jne:REG', 'tracking_number' => 'ABC124'])->assertSessionHasNoErrors();
        $this->assertSame([OrderStatus::Shipped, 'ABC124'], [$order->refresh()->status, $order->shipment?->tracking_number]);
        Mail::assertQueued(OrderMail::class, fn (OrderMail $mail) => $mail->kind === OrderStatus::Shipped);
        (new OrderMail($order, OrderStatus::Shipped))->assertSeeInHtml('ABC124');

        $this->travel(6)->days();
        $this->artisan('sillo:complete-orders');
        $this->assertSame(OrderStatus::Shipped, $order->refresh()->status);
        $this->travel(1)->days();
        $this->artisan('sillo:complete-orders');
        $this->assertSame(OrderStatus::Completed, $order->refresh()->status);
    }

    public function test_unpaid_orders_cannot_be_poured(): void
    {
        $order = $this->placeOrder();
        $this->actingAs($this->admin)->post('/admin/daftar-tuang/'.$order->allocations()->value('bottle_allocations.id'));

        $this->assertSame(500, Bottle::sole()->remaining);
    }

    public function test_the_buyer_sees_tracking_and_confirms_arrival(): void
    {
        $order = $this->paidOrder();
        $this->actingAs($this->admin);
        $this->post('/admin/daftar-tuang/'.$order->allocations()->value('bottle_allocations.id'));
        $this->post("/admin/pesanan/{$order->number}/kirim", ['courier' => 'jne:REG', 'tracking_number' => 'ABC123']);

        $this->get("/pesanan/{$order->number}")->assertInertia(fn (Assert $page) => $page
            ->where('order.shipment.number', 'ABC123')
            ->loadDeferredProps(fn (Assert $page) => $page->has('tracking', 2)));
        $this->post("/pesanan/{$order->number}/diterima");
        $this->assertSame(OrderStatus::Completed, $order->refresh()->status);
    }

    public function test_an_order_that_cannot_be_fulfilled_is_refunded(): void
    {
        $order = $this->paidOrder();
        $this->actingAs($this->admin);

        $this->post("/admin/pesanan/{$order->number}/perlu-refund", ['reason' => 'Botol pecah']);
        $this->assertSame([OrderStatus::NeedsRefund, 0], [$order->refresh()->status, Bottle::sole()->reserved]);

        $refund = fn (int $amount) => $this->post("/admin/pesanan/{$order->number}/refund", ['amount' => $amount, 'reference' => 'R-1']);
        $refund(68_001)->assertSessionHasErrors('amount');
        $refund(68_000)->assertSessionHasNoErrors();
        $refund(68_000)->assertSessionHasErrors('status');

        $this->assertSame([OrderStatus::Refunded, 68_000], [$order->refresh()->status, $order->payment?->refund_amount]);
        Mail::assertQueued(OrderMail::class, fn (OrderMail $mail) => $mail->kind === OrderStatus::Refunded);
    }

    public function test_the_report_uses_prices_from_the_order(): void
    {
        $this->paidOrder(2);
        $this->placeOrder(); // belum dibayar, jadi tidak ikut
        $row = ['name' => Order::query()->oldest('id')->firstOrFail()->items()->firstOrFail()->perfume_name,
            // 100.000 - 2 x 68.432 (modal) - 0,7% dari 118.000
            'sold' => 2, 'sales' => 100_000, 'cost' => 136_864, 'fee' => 826, 'profit' => -37_690];
        $this->actingAs($this->admin);
        $this->get('/admin/laporan')->assertInertia(fn (Assert $page) => $page->has('rows', 1)->where('rows.0', $row));

        PerfumePrice::query()->update(['price' => 999_000]);
        Bottle::query()->update(['purchase_price' => 1]);

        $this->get('/admin/laporan')->assertInertia(fn (Assert $page) => $page->where('rows.0', $row));
        $csv = $this->get('/admin/laporan/csv')->assertOk()->streamedContent();
        $this->assertStringContainsString(';2;100000;136864;826;-37690', $csv);
        $this->get('/admin/laporan?dari=2020-01-01&sampai=2020-01-31')->assertInertia(fn (Assert $page) => $page->has('rows', 0));
    }

    public function test_report_days_follow_jakarta_time(): void
    {
        $this->travelTo('2026-12-31 17:30:00'); // 1 Januari 2027 pukul 00.30 WIB
        $this->paidOrder();
        $this->actingAs($this->admin);

        $this->get('/admin/laporan?dari=2026-12-01&sampai=2026-12-31')->assertInertia(fn (Assert $page) => $page->has('rows', 0));
        $this->get('/admin/laporan')->assertInertia(fn (Assert $page) => $page->where('from', '2027-01-01')->has('rows', 1));
    }

    public function test_csv_cells_cannot_become_formulas(): void
    {
        foreach (['=1+1', '+1', '-1', '@A1', "\t=1"] as $cell) {
            $this->assertSame("'{$cell}", ReportController::safe($cell));
        }

        $this->assertSame('Dark Secret', ReportController::safe('Dark Secret'));
    }

    public function test_labels_cover_one_order_or_the_whole_day(): void
    {
        $first = $this->paidOrder(2);
        $this->paidOrder();
        $this->actingAs($this->admin);

        $this->get('/admin/label')->assertInertia(fn (Assert $page) => $page->has('labels', 3));
        $this->get("/admin/label?pesanan={$first->number}")->assertInertia(fn (Assert $page) => $page->has('labels', 2));
        $this->get('/admin/label?pesanan=SALAH')->assertInertia(fn (Assert $page) => $page->has('labels', 0));
    }

    public function test_orders_can_be_searched_and_annotated(): void
    {
        $order = $this->placeOrder();
        $this->actingAs($this->admin);

        $this->get('/admin/pesanan')->assertInertia(fn (Assert $page) => $page->has('orders.data', 0)->where('counts.menunggu', 1));
        $this->get('/admin/pesanan?cari=pembeli@')->assertInertia(fn (Assert $page) => $page->where('orders.data.0.number', $order->number));
        $this->put("/admin/pesanan/{$order->number}/catatan", ['admin_note' => 'Bungkus kado']);
        $this->get("/admin/pesanan/{$order->number}")->assertInertia(fn (Assert $page) => $page->where('order.admin_note', 'Bungkus kado'));
        $this->get("/pesanan/{$order->number}")->assertDontSee('Bungkus kado');
    }

    public function test_settings_are_saved_and_validated(): void
    {
        $this->openShop();
        $form = [
            'sales_closed' => true, 'shrinkage' => '0,5', 'packaging_cost' => 3500,
            'weights' => ['20' => 10, '50' => null, '100' => 30, 'box' => 100], 'origin' => null,
            'couriers' => ['jnt:EZ'], 'blocked_provinces' => ['Papua'],
            'payment_fees' => ['qris' => '0,7', 'gopay' => '2', 'transfer' => 4000],
            'contact' => ['email' => 'toko@example.com', 'whatsapp' => '+6281234567890'],
            'usage_estimates' => ['20' => 'sekitar 5 kali', '50' => null, '100' => null],
        ];
        $this->actingAs($this->admin);

        $this->put('/admin/pengaturan', [...$form, 'couriers' => ['pos:KILAT'], 'shrinkage' => 'x'])->assertSessionHasErrors(['couriers.0', 'shrinkage']);
        $this->put('/admin/pengaturan', $form)->assertSessionHasNoErrors();

        $this->assertSame([5, true, 2], [Setting::shrinkage(), Setting::salesClosed(), Setting::read('origin')['id']]);
        $this->assertSame(['qris' => 70, 'gopay' => 200, 'transfer' => 4000], Setting::read('payment_fees'));
        $this->assertSame('081234567890', Setting::read('contact')['whatsapp']);
        $this->get('/admin/pengaturan')->assertOk();
    }

    public function test_vouchers_and_bundles_are_managed(): void
    {
        $this->actingAs($this->admin);
        $voucher = ['code' => 'kenal10', 'percent' => true, 'value' => 10, 'max_discount' => 20_000, 'min_purchase' => null,
            'quota' => 5, 'starts_on' => null, 'ends_on' => '2027-01-31', 'is_active' => true];
        $this->post('/admin/voucher', [...$voucher, 'value' => 101])->assertSessionHasErrors('value');
        $this->post('/admin/voucher', $voucher)->assertSessionHasNoErrors();
        $this->post('/admin/voucher', $voucher)->assertSessionHasErrors('code');
        $saved = Voucher::sole();
        $this->assertSame(['KENAL10', '2027-01-31 16:59:59'], [$saved->code, $saved->ends_at?->toDateTimeString()]);
        $this->put("/admin/voucher/{$saved->id}", [...$voucher, 'is_active' => false])->assertSessionHasNoErrors();
        $this->assertFalse($saved->refresh()->is_active);
        $this->get('/admin/voucher')->assertOk();

        $ids = array_map(fn () => $this->perfume(prices: [20 => 20_000])->id, range(1, 5));
        $bundle = ['name' => 'Paket malam', 'perfumes' => $ids, 'is_visible' => true];
        $this->post('/admin/paket-coba', [...$bundle, 'perfumes' => [$ids[0], $ids[0], $ids[1], $ids[2], $ids[3]]])->assertSessionHasErrors();
        $this->post('/admin/paket-coba', $bundle)->assertSessionHasNoErrors();
        $this->put('/admin/paket-coba/'.Bundle::sole()->id, [...$bundle, 'perfumes' => array_reverse($ids)])->assertSessionHasNoErrors();
        $this->assertSame(array_reverse($ids), Bundle::sole()->perfumes->modelKeys());
        $this->put('/admin/paket-coba/diskon', ['discount' => 10]);
        $this->assertSame(10, Setting::read('pack_discount'));
        $this->get('/admin/paket-coba')->assertOk();
    }
}
