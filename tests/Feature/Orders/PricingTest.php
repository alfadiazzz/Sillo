<?php

namespace Tests\Feature\Orders;

use App\Models\Setting;
use App\Models\Voucher;
use App\Services\Checkout\Cart;
use App\Services\Checkout\PricingService;
use App\Services\Checkout\Quote;
use App\Services\Checkout\QuoteLine;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Shop\StocksPerfumes;
use Tests\TestCase;

class PricingTest extends TestCase
{
    use RefreshDatabase;
    use StocksPerfumes;

    private function quote(Cart $cart): Quote
    {
        return app(PricingService::class)->quote($cart);
    }

    public function test_split_always_adds_up_to_the_amount(): void
    {
        $this->assertSame([34, 33, 33], Money::split(100, [1, 1, 1]));
        $this->assertSame(['a' => 0, 'b' => 7], Money::split(7, ['a' => 0, 'b' => 3]));
        $this->assertSame([0, 0], Money::split(5, [0, 0]));
        $this->assertSame(9_999, array_sum(Money::split(9_999, [29_500, 35_000, 46_250])));
    }

    public function test_the_price_comes_from_the_database_not_from_the_cart(): void
    {
        $perfume = $this->perfume(prices: [50 => 29_500]);
        $cart = new Cart;
        $cart->add($perfume->id, 50, 2, 1);

        $quote = $this->quote($cart);

        $this->assertSame(59_000, $quote->total());
        $this->assertSame([29_500, 1], [$quote->lines[0]->price, $quote->lines[0]->seenPrice]);
    }

    public function test_voucher_is_counted_after_the_pack_discount_and_spread_over_items(): void
    {
        Setting::put('pack_discount', 10);
        Voucher::factory()->create(['code' => 'TES', 'value' => 10, 'max_discount' => 20_000]);
        $ids = array_map(fn () => $this->perfume(prices: [20 => 10_001])->id, range(1, 5));
        $single = $this->perfume(prices: [50 => 50_000]);
        $cart = new Cart;
        $cart->addPack($ids, 'Paket', 0);
        $cart->add($single->id, 50, 1, 50_000);
        $cart->setVoucher('TES');

        $quote = $this->quote($cart);

        $this->assertSame(100_005, $quote->itemsTotal);
        $this->assertSame(5_001, $quote->packDiscount);
        $this->assertSame(9_500, $quote->voucherDiscount);
        $this->assertSame(14_501, array_sum(array_map(fn (QuoteLine $line) => $line->discount, $quote->lines)));
    }

    public function test_voucher_limits(): void
    {
        $voucher = Voucher::factory()->make(['value' => 50, 'max_discount' => 20_000, 'min_purchase' => 30_000]);
        $this->assertSame(20_000, $voucher->discountFor(100_000));
        $this->assertNull($voucher->problem(30_000));
        $this->assertNotNull($voucher->problem(29_999));
        $this->assertNotNull(Voucher::factory()->make(['ends_at' => now()->subMinute()])->problem(1));
        $this->assertNotNull(Voucher::factory()->make(['starts_at' => now()->addMinute()])->problem(1));
        $this->assertNotNull(Voucher::factory()->make(['is_active' => false])->problem(1));
        $this->assertSame(5_000, Voucher::factory()->make(['type' => 'rupiah', 'value' => 15_000])->discountFor(5_000));
        $this->assertNotNull(Voucher::factory()->create(['quota' => 0])->problem(1));
    }

    public function test_sizes_that_share_a_bottle_are_checked_together(): void
    {
        // 10 ml dan 5 ml masing-masing muat sendiri, tetapi tidak bersama.
        $perfume = $this->perfume(prices: [50 => 50_000, 100 => 90_000], remaining: 110);
        $cart = new Cart;
        $cart->add($perfume->id, 50, 1, 50_000);
        $cart->add($perfume->id, 100, 1, 90_000);

        $quote = $this->quote($cart);

        $this->assertTrue($quote->hasSoldOut());
        $this->assertSame([true, false], array_map(fn (QuoteLine $line) => $line->soldOut, $quote->lines));
        $this->assertSame(90_000, $quote->total());
    }

    public function test_hidden_perfumes_and_incomplete_packs_cannot_be_bought(): void
    {
        $hidden = $this->perfume(['is_visible' => false]);
        $ids = array_map(fn () => $this->perfume()->id, range(1, 4));
        $empty = $this->perfume(remaining: 0);
        $cart = new Cart;
        $cart->add($hidden->id, 20, 1, 40_000);
        $cart->addPack([...$ids, $empty->id], null, 200_000);

        $quote = $this->quote($cart);

        $this->assertSame(0, $quote->total());
        $this->assertSame(0, $quote->count());
    }
}
