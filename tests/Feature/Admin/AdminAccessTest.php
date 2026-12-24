<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\Bottle;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Route as RoutingRoute;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class AdminAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_sent_to_login(): void
    {
        $this->get('/admin')->assertRedirect(route('login'));
    }

    public function test_customers_get_403(): void
    {
        $this->actingAs(User::factory()->withTwoFactor()->create())->get('/admin')->assertForbidden();
    }

    public function test_customers_cannot_change_stock(): void
    {
        $bottle = Bottle::factory()->create();

        $this->actingAs(User::factory()->withTwoFactor()->create())
            ->post(route('admin.bottles.adjust', $bottle), ['direction' => 'kurang', 'amount' => '10', 'reason' => 'Coba'])
            ->assertForbidden();

        $this->assertSame(1000, $bottle->refresh()->remaining);
    }

    public function test_every_admin_route_is_behind_the_admin_middleware(): void
    {
        $routes = collect(Route::getRoutes()->getRoutes())
            ->filter(fn (RoutingRoute $route) => str_starts_with($route->uri(), 'admin'));

        $this->assertGreaterThan(10, $routes->count());
        $routes->each(fn (RoutingRoute $route) => $this->assertContains('admin', $route->gatherMiddleware(), $route->uri()));
    }

    public function test_admin_without_two_factor_must_enable_it_first(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        $this->actingAs($admin)->get(route('admin.perfumes.index'))->assertRedirect(route('security.edit'));
    }

    public function test_admin_with_unconfirmed_two_factor_is_still_refused(): void
    {
        $admin = User::factory()->admin()->create(['two_factor_confirmed_at' => null]);

        $this->actingAs($admin)->get(route('admin.perfumes.index'))->assertRedirect(route('security.edit'));
    }

    public function test_admin_with_two_factor_can_enter(): void
    {
        $this->actingAs(User::factory()->admin()->create())->get('/admin')->assertRedirect(route('admin.perfumes.index'));
        $this->get(route('admin.perfumes.index'))->assertOk();
    }

    public function test_the_dashboard_sends_admins_to_the_admin_area(): void
    {
        $this->actingAs(User::factory()->admin()->create())->get(route('dashboard'))->assertRedirect(route('admin.index'));
    }

    public function test_registration_ignores_a_role(): void
    {
        $this->post(route('register.store'), [
            'name' => 'Penyusup',
            'email' => 'penyusup@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'role' => 'admin',
        ]);

        $this->assertSame(UserRole::Customer, User::sole()->role);
    }

    public function test_profile_update_ignores_a_role(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patch(route('profile.update'), ['name' => 'Baru', 'email' => $user->email, 'role' => 'admin']);

        $this->assertSame('Baru', $user->refresh()->name);
        $this->assertSame(UserRole::Customer, $user->role);
    }

    public function test_the_command_creates_an_admin(): void
    {
        $this->artisan('sillo:make-admin', ['email' => 'pemilik@example.com'])
            ->expectsQuestion('Nama', 'Pemilik')
            ->expectsQuestion('Kata sandi (minimal 12 karakter)', 'kata-sandi-panjang')
            ->assertSuccessful();

        $admin = User::sole();
        $this->assertSame(UserRole::Admin, $admin->role);
        $this->assertNotNull($admin->email_verified_at);
        $this->assertTrue(Hash::check('kata-sandi-panjang', $admin->password));
    }

    public function test_the_command_promotes_a_verified_account_after_confirmation(): void
    {
        $user = User::factory()->create();

        $this->artisan('sillo:make-admin', ['email' => $user->email])
            ->expectsConfirmation("Jadikan akun {$user->email} yang sudah ada sebagai admin?", 'yes')
            ->assertSuccessful();

        $this->assertSame(UserRole::Admin, $user->refresh()->role);
    }

    public function test_the_command_refuses_an_unverified_account(): void
    {
        $user = User::factory()->unverified()->create();

        $this->artisan('sillo:make-admin', ['email' => $user->email])->assertFailed();

        $this->assertSame(UserRole::Customer, $user->refresh()->role);
    }
}
