<?php

namespace Tests\Feature\Admin;

use App\Enums\BottleStatus;
use App\Models\Bottle;
use App\Models\Order;
use App\Models\Perfume;
use App\Models\User;
use App\Services\Stock\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BottleManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create();
        $this->actingAs($this->admin);
    }

    public function test_a_bottle_is_added_in_ml_and_stored_in_tenths(): void
    {
        $this->post(route('admin.bottles.store', Perfume::factory()->create()), [
            'initial_volume' => '100', 'remaining' => '52,5', 'purchase_price' => '1500000', 'batch_code' => '4K21A',
        ])->assertSessionHasNoErrors();

        $bottle = Bottle::sole();
        $this->assertSame([1000, 525, 1_500_000, '4K21A'], [$bottle->initial_volume, $bottle->remaining, $bottle->purchase_price, $bottle->batch_code]);
        $this->assertSame($this->admin->id, $bottle->movements()->sole()->user_id);
    }

    public function test_a_bottle_cannot_hold_more_than_its_initial_volume(): void
    {
        $url = route('admin.bottles.store', Perfume::factory()->create());

        $this->post($url, ['initial_volume' => '50', 'remaining' => '50,1', 'purchase_price' => '1'])->assertSessionHasErrors('remaining');
        $this->post($url, ['initial_volume' => '0', 'remaining' => '0', 'purchase_price' => '1'])->assertSessionHasErrors('initial_volume');
        $this->post($url, ['initial_volume' => '5,25', 'remaining' => '1', 'purchase_price' => '1'])->assertSessionHasErrors('initial_volume');
        $this->assertSame(0, Bottle::count());
    }

    public function test_an_adjustment_shows_up_in_the_history(): void
    {
        $bottle = Bottle::factory()->create();

        $this->post(route('admin.bottles.adjust', $bottle), ['direction' => 'kurang', 'amount' => '2,5', 'reason' => 'Tumpah'])
            ->assertSessionHasNoErrors();

        $this->get(route('admin.bottles.show', $bottle))->assertInertia(fn (Assert $page) => $page
            ->component('admin/bottles/show')
            ->where('bottle.remaining', 975)
            ->where('movements.0.reason', 'Tumpah')
            ->where('movements.0.remaining_delta', -25)
            ->where('movements.0.user', $this->admin->name));
    }

    public function test_an_adjustment_needs_a_reason(): void
    {
        $bottle = Bottle::factory()->create();

        $this->post(route('admin.bottles.adjust', $bottle), ['direction' => 'kurang', 'amount' => '2', 'reason' => ' '])
            ->assertSessionHasErrors('reason');

        $this->assertSame(1000, $bottle->refresh()->remaining);
    }

    public function test_a_refused_adjustment_names_the_affected_orders(): void
    {
        $bottle = Bottle::factory()->free(100)->create();
        $order = Order::factory()->withItem($bottle->perfume, 50)->create();
        app(StockService::class)->reserve($order);

        $response = $this->post(route('admin.bottles.adjust', $bottle), ['direction' => 'kurang', 'amount' => '9', 'reason' => 'Pecah']);

        $response->assertSessionHasErrors('amount');
        $this->assertStringContainsString($order->number, session('errors')->first('amount'));
        $this->assertSame(100, $bottle->refresh()->remaining);
    }

    public function test_editing_a_bottle_cannot_touch_its_volume(): void
    {
        $bottle = Bottle::factory()->create();

        $this->patch(route('admin.bottles.update', $bottle), [
            'purchase_price' => '900000', 'batch_code' => 'B2', 'status' => 'nonaktif',
            'remaining' => 1, 'reserved' => 5, 'initial_volume' => 1,
        ])->assertSessionHasNoErrors();

        $bottle->refresh();
        $this->assertSame([900_000, 'B2', BottleStatus::Inactive], [$bottle->purchase_price, $bottle->batch_code, $bottle->status]);
        $this->assertSame([1000, 1000, 0], [$bottle->initial_volume, $bottle->remaining, $bottle->reserved]);
    }
}
