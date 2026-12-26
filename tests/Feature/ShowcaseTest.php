<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ShowcaseTest extends TestCase
{
    use RefreshDatabase;

    public function test_showcase_only_opens_pages_that_store_nothing(): void
    {
        config(['app.showcase' => true]);

        $this->get('/koleksi')->assertOk()->assertHeader('X-Robots-Tag', 'noindex')
            ->assertInertia(fn (Assert $page) => $page->where('salesClosed', true)->where('showcase', true));

        foreach (['/login', '/register', '/admin', '/checkout', '/lacak', '/settings/profile'] as $path) {
            $this->assertContains($this->get($path)->status(), [302, 423], $path);
        }

        $this->get('/login')->assertStatus(423);
        $this->post('/register', ['name' => 'A', 'email' => 'a@example.com'])->assertStatus(423);
        $this->post('/checkout')->assertStatus(423);
        $this->post('/midtrans/notifikasi')->assertStatus(423);
    }

    public function test_the_normal_store_is_not_limited(): void
    {
        $this->get('/login')->assertOk()->assertHeaderMissing('X-Robots-Tag');
    }
}
