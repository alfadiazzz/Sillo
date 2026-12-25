<?php

namespace Tests\Feature\Shop;

use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LaunchTest extends TestCase
{
    use RefreshDatabase;
    use StocksPerfumes;

    public function test_sitemap_lists_only_visible_perfumes_and_robots_points_to_it(): void
    {
        $this->perfume(['slug' => 'tampil']);
        $this->perfume(['slug' => 'rahasia', 'is_visible' => false]);

        $xml = (string) $this->get('/sitemap.xml')->assertOk()->assertHeader('Content-Type', 'application/xml')->getContent();
        $this->assertNotFalse(simplexml_load_string($xml));
        $this->assertStringContainsString('/parfum/tampil</loc>', $xml);
        $this->assertStringNotContainsString('rahasia', $xml);
        $this->get('/robots.txt')->assertSee('Disallow: /admin')->assertSee('Sitemap: '.url('/sitemap.xml'));
    }

    public function test_product_data_follows_stock_and_invents_no_rating(): void
    {
        $this->perfume(['slug' => 'a'], [20 => 15_500, 100 => 64_500], remaining: 60);

        $this->get('/parfum/a')->assertInertia(fn (Assert $page) => $page
            ->where('schema.offers.0.availability', 'https://schema.org/InStock')->where('schema.offers.0.price', 15_500)
            ->where('schema.offers.1.availability', 'https://schema.org/OutOfStock')
            ->missing('schema.aggregateRating'));

        Setting::put('sales_closed', true);
        $this->get('/parfum/a')->assertInertia(fn (Assert $page) => $page->where('schema.offers.0.availability', 'https://schema.org/OutOfStock'));
    }

    public function test_policy_pages_open_and_shipping_time_comes_from_the_owner(): void
    {
        foreach (['pengiriman', 'pengembalian', 'privasi'] as $page) {
            $this->get("/{$page}")->assertOk()->assertInertia(fn (Assert $view) => $view->where('page', $page)->where('shippingTime', ''));
        }

        Setting::put('shipping_time', 'Dua hari.');
        $this->get('/pengiriman')->assertInertia(fn (Assert $view) => $view->where('shippingTime', 'Dua hari.'));
    }

    public function test_pages_carry_security_headers(): void
    {
        $response = $this->get('/')->assertHeader('X-Frame-Options', 'DENY')->assertHeader('X-Content-Type-Options', 'nosniff');
        $policy = (string) $response->headers->get('Content-Security-Policy');
        preg_match("/'nonce-([^']+)'/", $policy, $nonce);

        $this->assertStringContainsString("object-src 'none'", $policy);
        $response->assertSee('nonce="'.($nonce[1] ?? 'hilang').'"', false);
    }

    public function test_sign_ups_are_limited_per_address(): void
    {
        foreach (range(1, 20) as $try) {
            $this->post('/register', [])->assertSessionHasErrors('email');
        }

        $this->post('/register', [])->assertTooManyRequests();
        $this->get('/register')->assertOk();
    }
}
