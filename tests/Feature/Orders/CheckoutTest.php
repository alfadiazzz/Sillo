<?php

namespace Tests\Feature\Orders;

use App\Enums\OrderStatus;
use App\Mail\OrderMail;
use App\Models\Bottle;
use App\Models\Order;
use App\Models\Setting;
use App\Models\User;
use App\Models\Voucher;
use App\Services\Checkout\Cart;
use App\Services\Checkout\CheckoutData;
use App\Services\Checkout\CheckoutService;
use App\Services\Orders\OrderStateMachine;
use App\Support\Destination;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use PlacesOrders;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    public function test_a_guest_places_an_order_and_its_stock_is_held(): void
    {
        $order = $this->placeOrder(quantity: 2);

        $this->assertMatchesRegularExpression('/^SLO-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/', $order->number);
        $this->assertSame([OrderStatus::AwaitingPayment, 118_000, 100_000, 18_000], [$order->status, $order->total, $order->items_total, $order->shipping_cost]);
        $this->assertSame(['pembeli@example.com', '081234567890', 130], [$order->email, $order->phone, $order->weight]);
        $this->assertSame(106, Bottle::sole()->reserved);
        $this->assertTrue($order->expires_at?->equalTo($order->created_at->addMinutes(60)));
        // 5,3 ml dari botol 100 ml seharga 1.234.567, ditambah kemasan 3.000.
        $this->assertSame([68_432, 68_432], $order->allocations()->pluck('cost')->all());
        $this->assertNotNull($order->payment?->token);
        Mail::assertQueued(OrderMail::class, fn (OrderMail $mail) => $mail->hasTo('pembeli@example.com') && $mail->kind === OrderStatus::AwaitingPayment);
        $this->get("/pesanan/{$order->number}")->assertOk()->assertDontSee('68432');
    }

    public function test_a_changed_price_from_the_browser_never_changes_what_is_paid(): void
    {
        $this->openShop();
        $perfume = $this->perfume(prices: [50 => 50_000]);

        $this->withCart([[$perfume->id, 50, 1, 1]])
            ->post('/checkout', $this->form(18_001, ['price' => 1, 'shipping_cost' => 0]))
            ->assertSessionHasErrors('cart');
        $this->assertSame(0, Order::count());

        $this->withCart([[$perfume->id, 50, 1, 1]])
            ->post('/checkout', $this->form(68_000, ['price' => 1, 'shipping_cost' => 0]))
            ->assertSessionHasNoErrors();
        $this->assertSame(68_000, Order::sole()->total);
    }

    public function test_a_double_click_makes_one_order(): void
    {
        $this->openShop();
        $perfume = $this->perfume(prices: [50 => 50_000]);
        $form = $this->form(68_000);

        $first = $this->withCart([[$perfume->id, 50, 1, 50_000]])->post('/checkout', $form);
        $second = $this->withCart([[$perfume->id, 50, 1, 50_000]])->post('/checkout', $form);

        $this->assertSame(1, Order::count());
        $this->assertSame($first->headers->get('Location'), $second->headers->get('Location'));
        $this->assertSame(53, Bottle::sole()->reserved);
    }

    public function test_the_same_checkout_key_from_another_browser_does_not_open_the_order(): void
    {
        $this->openShop();
        $perfume = $this->perfume(prices: [50 => 50_000]);
        $form = $this->form(68_000);
        $this->withCart([[$perfume->id, 50, 1, 50_000]])->post('/checkout', $form);
        $this->flushSession();

        $this->withCart([[$perfume->id, 50, 1, 50_000]])->post('/checkout', [...$form, 'email' => 'lain@example.com'])->assertNotFound();
        $this->get('/pesanan/'.Order::sole()->number)->assertNotFound();
    }

    public function test_sold_out_items_stop_the_order_without_holding_stock(): void
    {
        $this->openShop();
        $perfume = $this->perfume(prices: [50 => 50_000], remaining: 100);

        $this->withCart([[$perfume->id, 50, 2, 50_000]])->post('/checkout', $this->form(118_000))->assertSessionHasErrors('cart');
        $this->withCart([[$perfume->id, 50, 2, 50_000]])->get('/checkout')->assertRedirect('/keranjang');

        $this->assertSame([0, 0], [Order::count(), Bottle::sole()->reserved]);
    }

    public function test_closed_sales_refuse_new_orders_but_paid_orders_go_on(): void
    {
        $paid = $this->placeOrder();
        $this->notifyPayment($paid)->assertOk();
        $waiting = $this->placeOrder();
        Setting::put('sales_closed', true);
        $perfume = $this->perfume(prices: [50 => 50_000]);

        $this->withCart([[$perfume->id, 50, 1, 50_000]])->post('/checkout', $this->form(68_000))->assertSessionHasErrors('cart');
        $this->withCart([[$perfume->id, 50, 1, 50_000]])->get('/checkout')->assertRedirect('/keranjang');
        $this->assertSame(2, Order::count());

        app(OrderStateMachine::class)->transition($paid, OrderStatus::Poured);
        $this->notifyPayment($waiting)->assertOk();
        $this->assertSame([OrderStatus::Poured, OrderStatus::Paid], Order::query()->orderBy('id')->pluck('status')->all());
    }

    public function test_shipping_is_never_free_when_the_provider_fails(): void
    {
        $this->openShop();
        $this->shippingProvider()->down = true;
        $perfume = $this->perfume(prices: [50 => 50_000]);
        $cart = $this->withCart([[$perfume->id, 50, 1, 50_000]]);

        $cart->postJson('/checkout/ongkir', ['destination' => Destination::seal(self::BANDUNG)])->assertStatus(503);
        $cart->post('/checkout', $this->form(50_000))->assertSessionHasErrors('courier');
        $this->assertSame(0, Order::count());
    }

    /** @param  array<string, mixed>  $settings */
    #[DataProvider('incompleteSettings')]
    public function test_shipping_needs_complete_settings(array $settings): void
    {
        $this->openShop();
        foreach ($settings as $key => $value) {
            $value === null ? Setting::query()->whereKey($key)->delete() : Setting::put($key, $value);
        }
        $perfume = $this->perfume(prices: [50 => 50_000]);

        $this->withCart([[$perfume->id, 50, 1, 50_000]])
            ->postJson('/checkout/ongkir', ['destination' => Destination::seal(self::BANDUNG)])
            ->assertStatus(503);
        $this->assertSame(0, $this->shippingProvider()->calls);
    }

    /** @return array<string, array{array<string, mixed>}> */
    public static function incompleteSettings(): array
    {
        return [
            'berat belum diisi' => [['weights' => ['20' => 10, '50' => null, '100' => 25, 'box' => 100]]],
            'kota asal belum diisi' => [['origin' => null]],
            'semua kurir mati' => [['couriers' => []]],
        ];
    }

    public function test_only_active_couriers_are_offered_and_answers_are_cached(): void
    {
        $this->openShop();
        $perfume = $this->perfume(prices: [50 => 50_000]);
        $cart = $this->withCart([[$perfume->id, 50, 1, 50_000]]);

        foreach (range(1, 2) as $ignored) {
            $cart->postJson('/checkout/ongkir', ['destination' => Destination::seal(self::BANDUNG)])
                ->assertOk()
                ->assertExactJson(['rates' => [
                    ['key' => 'jne:REG', 'name' => 'JNE REG', 'cost' => 18_000, 'etd' => '2 sampai 3 hari'],
                    ['key' => 'sicepat:REG', 'name' => 'SiCepat REG', 'cost' => 19_000, 'etd' => '2 sampai 3 hari'],
                ]]);
        }

        $this->assertSame(1, $this->shippingProvider()->calls);
        $cart->post('/checkout', $this->form(70_000, ['courier' => 'jnt:EZ']))->assertSessionHasErrors('courier');
    }

    public function test_blocked_provinces_and_tampered_destinations_are_refused(): void
    {
        $this->openShop();
        Setting::put('blocked_provinces', ['Jawa Barat']);
        $perfume = $this->perfume(prices: [50 => 50_000]);
        $cart = $this->withCart([[$perfume->id, 50, 1, 50_000]]);

        $cart->getJson('/checkout/tujuan?q=bandung')->assertOk()->assertJsonPath('results.0.served', false);
        $cart->postJson('/checkout/ongkir', ['destination' => Destination::seal(self::BANDUNG)])->assertStatus(422);
        $cart->post('/checkout', $this->form(68_000))->assertSessionHasErrors('destination');
        $cart->post('/checkout', $this->form(68_000, ['destination' => '{"id":2}']))->assertSessionHasErrors('destination');
        $this->assertSame(0, Order::count());
    }

    public function test_the_last_voucher_is_used_once_and_returned_when_the_order_is_cancelled(): void
    {
        $this->openShop();
        $voucher = Voucher::factory()->create(['quota' => 1]);
        $perfume = $this->perfume(prices: [50 => 50_000]);
        $cart = [[$perfume->id, 50, 1, 50_000]];

        $this->withCart($cart, 'TES10')->post('/checkout', $this->form(63_000))->assertSessionHasNoErrors();
        $this->withCart($cart, 'TES10')->post('/checkout', $this->form(63_000))->assertSessionHasErrors('cart');
        $order = Order::sole();
        $this->assertSame([5_000, 1], [$order->voucher_discount, $voucher->uses()->count()]);

        $this->post("/pesanan/{$order->number}/batal");
        $this->assertSame([OrderStatus::Cancelled, 0, 0], [$order->refresh()->status, $voucher->uses()->count(), Bottle::sole()->reserved]);
    }

    public function test_the_cart_shows_what_changed(): void
    {
        $gone = $this->perfume(prices: [50 => 30_000], remaining: 10);
        $dearer = $this->perfume(prices: [20 => 20_000]);

        $this->withCart([[$gone->id, 50, 1, 30_000], [$dearer->id, 20, 2, 17_500]])->get('/keranjang')
            ->assertInertia(fn (Assert $page) => $page->component('keranjang')
                ->where('cartCount', 3)
                ->where('cart.soldOut', true)
                ->where('cart.lines.0.soldOut', true)
                ->where('cart.lines.1.price', 20_000)
                ->where('cart.lines.1.seenPrice', 17_500)
                ->where('cart.total', 40_000));
    }

    public function test_adding_to_the_cart_checks_the_stock(): void
    {
        $perfume = $this->perfume(prices: [50 => 30_000], remaining: 110);
        $add = fn (int $quantity) => $this->post('/keranjang', ['perfume' => $perfume->id, 'size' => 50, 'quantity' => $quantity]);

        $add(3)->assertSessionHasErrors('quantity');
        $add(2)->assertSessionHasNoErrors()->assertCookie(Cart::COOKIE, json_encode(['l' => [[$perfume->id, 50, 2, 30_000]], 'p' => [], 'v' => null]));
        $this->withCart([[$perfume->id, 50, 2, 30_000]]);
        $add(1)->assertSessionHasErrors('quantity');
    }

    public function test_a_damaged_cart_cookie_is_an_empty_cart(): void
    {
        foreach (['bukan json', '[]', '{"l":"x"}', '{"l":[[1]]}', '{"l":[["a","b","c","d"]],"p":{"x":[1]}}'] as $value) {
            $this->withCookie(Cart::COOKIE, $value)->get('/keranjang')->assertOk()
                ->assertInertia(fn (Assert $page) => $page->where('cartCount', 0));
        }
    }

    public function test_a_signed_in_order_belongs_to_the_account(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);
        $order = $this->placeOrder();
        $this->assertSame($user->id, $order->user_id);

        $this->flushSession();
        $this->actingAs($user)->get("/pesanan/{$order->number}")->assertOk();
        $this->actingAs(User::factory()->create())->get("/pesanan/{$order->number}")->assertNotFound();
        $this->actingAs(User::factory()->admin()->create())->get("/pesanan/{$order->number}")->assertNotFound();
    }

    public function test_service_returns_the_existing_order_for_a_repeated_key(): void
    {
        $order = $this->placeOrder();
        $data = new CheckoutData($order->checkout_key ?? '', 'a', $order->email, '081234567890', 'x', null, self::BANDUNG, 'jne:REG', 1, null);

        $this->assertTrue(app(CheckoutService::class)->place(new Cart, $data)->is($order));
    }
}
