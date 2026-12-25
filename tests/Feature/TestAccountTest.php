<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\TestAccountSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PragmaRX\Google2FA\Google2FA;
use RuntimeException;
use Tests\TestCase;

class TestAccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_both_accounts_can_sign_in_as_written_in_the_readme(): void
    {
        $this->seed(TestAccountSeeder::class);
        $this->seed(TestAccountSeeder::class);
        $this->assertSame(2, User::count());

        $this->post(route('login.store'), ['email' => 'pembeli@sillo.test', 'password' => TestAccountSeeder::PASSWORD]);
        $this->assertAuthenticated();
        $this->get('/admin')->assertForbidden();
        $this->post(route('logout'));

        $this->post(route('login.store'), ['email' => 'admin@sillo.test', 'password' => TestAccountSeeder::PASSWORD])
            ->assertRedirect(route('two-factor.login'));
        $this->post(route('two-factor.login.store'), [
            'code' => app(Google2FA::class)->getCurrentOtp(TestAccountSeeder::TWO_FACTOR_SECRET),
        ]);
        $this->get('/admin')->assertRedirect(route('admin.perfumes.index'));

        $readme = file_get_contents(base_path('README.md'));
        foreach (['pembeli@sillo.test', 'admin@sillo.test', TestAccountSeeder::PASSWORD, TestAccountSeeder::TWO_FACTOR_SECRET, TestAccountSeeder::RECOVERY_CODES[0]] as $text) {
            $this->assertStringContainsString($text, $readme);
        }
    }

    public function test_test_accounts_are_refused_outside_local(): void
    {
        $this->app['env'] = 'production';

        try {
            (new TestAccountSeeder)->run();
            $this->fail('Akun tes seharusnya ditolak.');
        } catch (RuntimeException) {
            $this->assertSame(0, User::count());
        }
    }
}
