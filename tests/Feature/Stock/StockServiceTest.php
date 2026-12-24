<?php

namespace Tests\Feature\Stock;

use App\Enums\AllocationStatus;
use App\Enums\BottleStatus;
use App\Exceptions\InsufficientStockException;
use App\Exceptions\StockAdjustmentException;
use App\Models\Bottle;
use App\Models\Order;
use App\Models\Perfume;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\Stock\BottleData;
use App\Services\Stock\StockService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use LogicException;
use Tests\TestCase;

class StockServiceTest extends TestCase
{
    use RefreshDatabase;

    private StockService $stock;

    private Perfume $perfume;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->stock = app(StockService::class);
        $this->perfume = Perfume::factory()->create();
        $this->admin = User::factory()->create();
    }

    private function bottle(int $free): Bottle
    {
        return Bottle::factory()->for($this->perfume)->free($free)->create();
    }

    private function order(int $size, int $quantity = 1): Order
    {
        return Order::factory()->withItem($this->perfume, $size, $quantity)->create();
    }

    private function reserveFails(Order $order): void
    {
        try {
            $this->stock->reserve($order);
            $this->fail('Pesanan seharusnya ditolak.');
        } catch (InsufficientStockException) {
            $this->assertSame(0, $order->allocations()->count());
            $this->assertSame(0, (int) Bottle::sum('reserved'));
            $this->assertSame(0, StockMovement::count());
        }
    }

    public function test_receiving_a_bottle_records_its_volume_and_history(): void
    {
        $bottle = $this->stock->receiveBottle($this->perfume, new BottleData(1000, 400, 1_500_000, '4K21A'), $this->admin);

        $this->assertSame([1000, 400, 0], [$bottle->initial_volume, $bottle->remaining, $bottle->reserved]);
        $movement = $bottle->movements()->sole();
        $this->assertSame([400, 0, 400], [$movement->remaining_delta, $movement->reserved_delta, $movement->remaining_after]);
        $this->assertSame($this->admin->id, $movement->user_id);
    }

    public function test_availability_is_counted_per_bottle(): void
    {
        $this->bottle(700);
        $this->assertSame(13, $this->stock->availableDecants($this->perfume->id, 50));

        $this->bottle(30);
        $this->bottle(30);
        $this->assertSame(13, $this->stock->availableDecants($this->perfume->id, 50));
    }

    public function test_availability_ignores_reserved_volume_and_inactive_bottles(): void
    {
        $this->bottle(106);
        $this->bottle(500)->update(['status' => BottleStatus::Inactive]);
        $this->stock->reserve($this->order(50));

        $this->assertSame(1, $this->stock->availableDecants($this->perfume->id, 50));
    }

    public function test_availability_for_many_perfumes_uses_one_bottle_query(): void
    {
        $this->bottle(106);
        $other = Bottle::factory()->free(60)->create();
        Setting::shrinkage();

        DB::enableQueryLog();
        $result = $this->stock->availability([$this->perfume->id, $other->perfume_id, 999_999]);

        $this->assertCount(2, DB::getQueryLog());
        $this->assertSame([20 => 4, 50 => 2, 100 => 1], $result[$this->perfume->id]);
        $this->assertSame([20 => 2, 50 => 1, 100 => 0], $result[$other->perfume_id]);
        $this->assertSame([20 => 0, 50 => 0, 100 => 0], $result[999_999]);
    }

    public function test_ten_ml_cannot_become_two_five_ml_decants(): void
    {
        $this->bottle(100);

        $this->reserveFails($this->order(50, 2));
    }

    public function test_two_bottles_are_never_mixed_for_one_decant(): void
    {
        $this->bottle(30);
        $this->bottle(30);

        $this->reserveFails($this->order(50));
    }

    public function test_the_smallest_sufficient_bottle_is_used_first(): void
    {
        $large = $this->bottle(200);
        $small = $this->bottle(60);

        $this->stock->reserve($this->order(50));

        $this->assertSame(53, $small->refresh()->reserved);
        $this->assertSame(0, $large->refresh()->reserved);
    }

    public function test_one_order_item_can_be_split_over_bottles_per_decant(): void
    {
        $first = $this->bottle(53);
        $second = $this->bottle(53);
        $order = $this->order(50, 2);

        $this->stock->reserve($order);

        $this->assertSame([53, 53], [$first->refresh()->reserved, $second->refresh()->reserved]);
        $this->assertSame(2, $order->allocations()->count());
    }

    public function test_larger_decants_are_placed_first(): void
    {
        $this->bottle(103);
        $this->bottle(110);
        $order = Order::factory()->withItem($this->perfume, 50, 2)->withItem($this->perfume, 100)->create();

        $this->stock->reserve($order);

        $this->assertSame(3, $order->allocations()->count());
    }

    public function test_the_whole_order_fails_when_one_item_is_short(): void
    {
        $this->bottle(500);
        $empty = Perfume::factory()->create();

        $this->reserveFails(Order::factory()->withItem($this->perfume, 50)->withItem($empty, 20)->create());
    }

    public function test_reserving_the_same_order_twice_holds_stock_once(): void
    {
        $bottle = $this->bottle(500);
        $order = $this->order(50);

        $this->stock->reserve($order);
        $this->stock->reserve($order);

        $this->assertSame(53, $bottle->refresh()->reserved);
    }

    public function test_a_released_order_can_be_reserved_again(): void
    {
        $bottle = $this->bottle(53);
        $order = $this->order(50);

        $this->stock->reserve($order);
        $this->stock->release($order);
        $this->stock->reserve($order);

        $this->assertSame(53, $bottle->refresh()->reserved);
    }

    public function test_pouring_twice_reduces_the_bottle_once(): void
    {
        $bottle = $this->bottle(500);
        $order = $this->order(50);
        $this->stock->reserve($order);
        $allocation = $order->allocations()->sole();

        $this->assertTrue($this->stock->pour($allocation, $this->admin));
        $this->assertFalse($this->stock->pour($allocation, $this->admin));

        $bottle->refresh();
        $this->assertSame([447, 0], [$bottle->remaining, $bottle->reserved]);
        $this->assertSame(AllocationStatus::Poured, $allocation->refresh()->status);
        $this->assertNotNull($allocation->poured_at);
    }

    public function test_a_released_decant_cannot_be_poured(): void
    {
        $this->bottle(500);
        $order = $this->order(50);
        $this->stock->reserve($order);
        $this->stock->release($order);

        $this->expectException(LogicException::class);
        $this->stock->pour($order->allocations()->sole(), $this->admin);
    }

    public function test_releasing_twice_does_not_go_negative(): void
    {
        $bottle = $this->bottle(500);
        $order = $this->order(50, 2);
        $this->stock->reserve($order);

        $this->stock->release($order);
        $this->stock->release($order);

        $bottle->refresh();
        $this->assertSame([500, 0], [$bottle->remaining, $bottle->reserved]);
    }

    public function test_release_keeps_poured_decants_out_of_the_bottle(): void
    {
        $bottle = $this->bottle(500);
        $order = $this->order(50, 2);
        $this->stock->reserve($order);
        $this->stock->pour($order->allocations()->firstOrFail(), $this->admin);

        $this->stock->release($order);

        $bottle->refresh();
        $this->assertSame([447, 0], [$bottle->remaining, $bottle->reserved]);
    }

    public function test_pour_uses_the_shrinkage_from_when_the_order_was_made(): void
    {
        $bottle = $this->bottle(500);
        $order = $this->order(50);
        $this->stock->reserve($order);
        Setting::create(['key' => 'shrinkage', 'value' => 9]);

        $this->stock->pour($order->allocations()->sole(), $this->admin);

        $this->assertSame(447, $bottle->refresh()->remaining);
        $this->assertSame(0, $bottle->reserved);
    }

    public function test_adjustment_changes_volume_and_keeps_the_reason(): void
    {
        $bottle = $this->bottle(500);

        $this->stock->adjust($bottle, -25, 'Tumpah saat menuang', $this->admin);

        $this->assertSame(475, $bottle->refresh()->remaining);
        $this->assertSame('Tumpah saat menuang', $bottle->movements()->sole()->reason);
    }

    public function test_adjustment_needs_a_reason(): void
    {
        $this->expectException(StockAdjustmentException::class);
        $this->stock->adjust($this->bottle(500), -10, '  ', $this->admin);
    }

    public function test_adjustment_below_reserved_volume_is_refused_and_names_the_orders(): void
    {
        $bottle = $this->bottle(100);
        $order = $this->order(50);
        $this->stock->reserve($order);

        try {
            $this->stock->adjust($bottle, -48, 'Tumpah', $this->admin);
            $this->fail('Koreksi seharusnya ditolak.');
        } catch (StockAdjustmentException $e) {
            $this->assertSame([$order->number], $e->orderNumbers);
        }

        $this->assertSame(100, $bottle->refresh()->remaining);

        $this->stock->adjust($bottle, -47, 'Tumpah', $this->admin);
        $this->assertSame(53, $bottle->refresh()->remaining);
    }

    public function test_adjustment_cannot_exceed_the_initial_volume(): void
    {
        $this->expectException(StockAdjustmentException::class);
        $this->stock->adjust($this->bottle(1000), 1, 'Selisih ukur', $this->admin);
    }

    public function test_the_database_refuses_reserved_volume_above_the_remaining_volume(): void
    {
        $this->expectException(QueryException::class);
        DB::table('bottles')->where('id', $this->bottle(100)->id)->update(['reserved' => 101]);
    }

    public function test_volume_cannot_be_mass_assigned(): void
    {
        $bottle = $this->bottle(500);
        $bottle->fill(['remaining' => 9999, 'reserved' => 1, 'initial_volume' => 9999]);

        $this->assertFalse($bottle->isDirty());
    }

    public function test_history_cannot_be_edited(): void
    {
        $bottle = $this->bottle(500);
        $this->stock->adjust($bottle, -10, 'Tumpah', $this->admin);

        $this->expectException(LogicException::class);
        $bottle->movements()->sole()->forceFill(['reason' => 'Lain'])->save();
    }

    public function test_history_adds_up_to_the_bottle_after_a_random_sequence(): void
    {
        mt_srand(20261225);
        foreach ([1000, 500, 300] as $volume) {
            $this->stock->receiveBottle($this->perfume, new BottleData($volume, $volume, 1_000_000), $this->admin);
        }
        $orders = [];

        for ($i = 0; $i < 120; $i++) {
            try {
                match (mt_rand(0, 3)) {
                    0, 1 => (function () use (&$orders) {
                        $order = $this->order([20, 50, 100][mt_rand(0, 2)], mt_rand(1, 3));
                        $orders[] = $order;
                        $this->stock->reserve($order);
                    })(),
                    2 => $orders && $this->stock->release($orders[mt_rand(0, count($orders) - 1)]),
                    3 => $orders && $orders[mt_rand(0, count($orders) - 1)]->allocations()
                        ->where('bottle_allocations.status', AllocationStatus::Reserved)
                        ->get()->each(fn ($allocation) => $this->stock->pour($allocation, $this->admin)),
                };
            } catch (InsufficientStockException) {
                // Penolakan karena stok habis memang diharapkan di sini.
            }
        }

        foreach (Bottle::all() as $bottle) {
            $this->assertSame($bottle->remaining, (int) $bottle->movements()->sum('remaining_delta'));
            $this->assertSame($bottle->reserved, (int) $bottle->movements()->sum('reserved_delta'));
            $held = $bottle->allocations()->where('status', AllocationStatus::Reserved)->get()->sum('volume');
            $this->assertSame($bottle->reserved, $held);
        }
        $this->assertGreaterThan(0, StockMovement::where('type', 'dituang')->count());
        $this->assertGreaterThan(0, StockMovement::where('type', 'dilepas')->count());
    }
}
