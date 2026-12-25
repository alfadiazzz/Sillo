<?php

namespace Tests\Feature\Shop;

use App\Enums\OrderStatus;
use App\Models\Address;
use App\Models\Order;
use App\Models\Review;
use App\Models\User;
use App\Support\Destination;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Orders\PlacesOrders;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use PlacesOrders;
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $changes
     * @return array<string, mixed>
     */
    private function address(array $changes = []): array
    {
        return [
            'label' => 'Rumah', 'name' => 'Pembeli Tes', 'phone' => '+62 812-3456-7890', 'address' => 'Jalan Contoh No. 1, RT 01',
            'destination' => Destination::seal(self::BANDUNG), 'is_main' => false, ...$changes,
        ];
    }

    private function completedOrder(): Order
    {
        $order = $this->placeOrder();
        $order->forceFill(['status' => OrderStatus::Completed])->save();

        return $order;
    }

    public function test_guest_orders_join_the_account_only_after_the_email_is_verified(): void
    {
        $order = $this->placeOrder();
        $user = User::factory()->unverified()->create(['email' => 'pembeli@example.com']);

        $this->flushSession();
        $this->actingAs($user)->get('/dashboard')->assertRedirect('/email/verify');
        $this->get("/pesanan/{$order->number}")->assertNotFound();
        $this->assertNull($order->refresh()->user_id);

        $user->markEmailAsVerified();
        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page->has('orders.data', 1)->where('orders.data.0.number', $order->number));
        $this->get("/pesanan/{$order->number}")->assertOk();

        $this->actingAs(User::factory()->create())->get('/dashboard')->assertInertia(fn (Assert $page) => $page->has('orders.data', 0));
        $this->get("/pesanan/{$order->number}")->assertNotFound();
    }

    public function test_one_address_is_always_the_main_one_and_others_cannot_touch_it(): void
    {
        $this->openShop();
        $user = User::factory()->create();
        $this->actingAs($user)->post('/akun/alamat', $this->address())->assertSessionHasNoErrors();
        $this->post('/akun/alamat', $this->address(['label' => 'Kantor', 'is_main' => true]))->assertSessionHasNoErrors();
        $this->post('/akun/alamat', $this->address(['phone' => '123', 'destination' => 'palsu', 'address' => 'x']))
            ->assertSessionHasErrors(['phone', 'address']);
        [$home, $office] = Address::query()->orderBy('id')->get()->all();
        $this->assertSame([false, true, '081234567890'], [$home->is_main, $office->is_main, $home->phone]);

        $perfume = $this->perfume();
        $this->withCart([[$perfume->id, 20, 1, 40_000]])->get('/checkout')->assertInertia(fn (Assert $page) => $page
            ->has('addresses', 2)->where('addresses.0.label', 'Kantor')->where('addresses.0.place.served', true));

        $this->delete("/akun/alamat/{$office->id}");
        $this->assertTrue($home->refresh()->is_main);

        $this->actingAs(User::factory()->create());
        $this->put("/akun/alamat/{$home->id}", $this->address(['name' => 'Orang lain']))->assertNotFound();
        $this->delete("/akun/alamat/{$home->id}")->assertNotFound();
        $this->assertSame('Pembeli Tes', $home->refresh()->name);
    }

    public function test_wishlist_is_saved_once_and_asks_guests_to_log_in(): void
    {
        $perfume = $this->perfume();
        $this->put("/akun/wishlist/{$perfume->id}")->assertRedirect('/login');

        $user = User::factory()->create();
        $this->actingAs($user)->put("/akun/wishlist/{$perfume->id}");
        $this->put("/akun/wishlist/{$perfume->id}");
        $this->assertSame(1, $user->wishlist()->count());
        $this->get("/parfum/{$perfume->slug}")->assertInertia(fn (Assert $page) => $page->where('wished', true));
        $this->get('/akun/wishlist')->assertInertia(fn (Assert $page) => $page->has('perfumes', 1));

        $this->delete("/akun/wishlist/{$perfume->id}");
        $this->assertSame(0, $user->wishlist()->count());
    }

    public function test_only_a_completed_order_can_be_reviewed_and_only_once(): void
    {
        $order = $this->placeOrder();
        $slug = $order->items->sole()->perfume?->slug;
        $url = "/pesanan/{$order->number}/ulasan/{$slug}";
        $review = ['rating' => 2, 'body' => 'Terlalu manis untukku.'];

        $this->post($url, $review)->assertRedirect("/pesanan/{$order->number}");
        $this->assertSame(0, Review::count());

        $order->forceFill(['status' => OrderStatus::Completed])->save();
        $this->get($url)->assertOk();
        $this->post($url, ['rating' => 6, 'body' => 'x'])->assertSessionHasErrors(['rating', 'body']);
        $this->post($url, $review)->assertSessionHasNoErrors();
        $this->post($url, ['rating' => 5, 'body' => 'Ulasan yang kedua kali.']);
        $this->assertSame([2, 'Pembeli'], [Review::sole()->rating, Review::sole()->name]);

        $this->post("/pesanan/{$order->number}/ulasan/{$this->perfume()->slug}", $review)->assertNotFound();
        $this->flushSession();
        $this->post($url, $review)->assertNotFound();
    }

    public function test_reviews_appear_after_approval_and_rejection_needs_a_reason(): void
    {
        $order = $this->completedOrder();
        $perfume = $order->items->sole()->perfume;
        $this->post("/pesanan/{$order->number}/ulasan/{$perfume?->slug}", ['rating' => 2, 'body' => 'Terlalu manis untukku.']);
        $review = Review::sole();
        $shown = fn (int $count) => $this->get("/parfum/{$perfume?->slug}")->assertInertia(fn (Assert $page) => $page->where('reviews.count', $count));
        $shown(0);

        $this->put("/admin/ulasan/{$review->id}", ['status' => 'tampil'])->assertRedirect('/login');
        $this->actingAs(User::factory()->admin()->create());
        $this->get('/admin/ulasan')->assertInertia(fn (Assert $page) => $page->where('waiting', 1)->where('reviews.data.0.sizes', [50]));
        $this->put("/admin/ulasan/{$review->id}", ['status' => 'ditolak'])->assertSessionHasErrors('reject_reason');
        $this->put("/admin/ulasan/{$review->id}", ['status' => 'ditolak', 'reject_reason' => 'kurang bagus'])->assertSessionHasErrors('reject_reason');
        $this->put("/admin/ulasan/{$review->id}", ['status' => 'tampil'])->assertSessionHasNoErrors();
        $shown(1);
        $this->put("/admin/ulasan/{$review->id}", ['status' => 'ditolak', 'reject_reason' => 'spam'])->assertSessionHasNoErrors();
        $shown(0);
    }

    public function test_deleting_the_account_keeps_the_order_record(): void
    {
        $order = $this->placeOrder();
        $user = User::factory()->create(['email' => 'pembeli@example.com']);
        $this->actingAs($user)->get('/dashboard');
        $this->post('/akun/alamat', $this->address());

        $this->delete('/settings/profile', ['password' => 'password'])->assertRedirect('/');
        $this->assertSame([0, null, 'pembeli@example.com'], [Address::count(), $order->refresh()->user_id, $order->email]);
    }
}
