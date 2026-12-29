<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\WaitlistEntry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WaitlistTest extends TestCase
{
    use RefreshDatabase;

    private function openWaitlist(): void
    {
        config(['app.showcase' => true]);
        Setting::put('contact', ['email' => 'toko@example.com', 'whatsapp' => null]);
    }

    public function test_a_visitor_can_leave_an_email_with_consent(): void
    {
        Mail::fake();
        $this->openWaitlist();
        $this->freezeSecond();

        $this->get('/kabari')->assertOk()->assertHeader('X-Robots-Tag', 'noindex')
            ->assertInertia(fn (Assert $page) => $page->component('kabari')->where('waitlistOpen', true));
        $this->post('/kabari', ['email' => ' Nama@Example.com ', 'consent' => '1'])
            ->assertRedirect('/kabari')->assertSessionHasNoErrors();

        $entry = WaitlistEntry::query()->sole();
        $this->assertSame('nama@example.com', $entry->email);
        $this->assertTrue($entry->consented_at->equalTo(now()));
        Mail::assertNothingOutgoing();
    }

    public function test_a_repeated_email_gets_the_same_answer_and_no_second_row(): void
    {
        $this->openWaitlist();

        foreach (['nama@example.com', 'NAMA@example.com'] as $email) {
            $this->post('/kabari', ['email' => $email, 'consent' => '1'])
                ->assertRedirect('/kabari')->assertSessionHasNoErrors();
        }

        $this->assertDatabaseCount('waitlist_entries', 1);
    }

    public function test_nothing_is_saved_without_consent_or_a_valid_email(): void
    {
        $this->openWaitlist();

        $this->post('/kabari', ['email' => 'nama@example.com'])->assertSessionHasErrors('consent');
        $this->post('/kabari', ['email' => 'nama', 'consent' => '1'])->assertSessionHasErrors('email');
        $this->assertDatabaseEmpty('waitlist_entries');
    }

    public function test_a_filled_trap_looks_successful_but_saves_nothing(): void
    {
        $this->openWaitlist();

        $this->post('/kabari', ['email' => 'bot@example.com', 'consent' => '1', 'catatan' => 'beli'])
            ->assertRedirect('/kabari')->assertSessionHasNoErrors();
        $this->assertDatabaseEmpty('waitlist_entries');
    }

    public function test_one_address_can_only_try_five_times_a_minute(): void
    {
        $this->openWaitlist();

        foreach (range(1, 5) as $try) {
            $this->post('/kabari', ['email' => "a{$try}@example.com", 'consent' => '1'])->assertSessionHasNoErrors();
        }

        $this->post('/kabari', ['email' => 'a6@example.com', 'consent' => '1'])->assertSessionHasErrors('email');
        $this->assertDatabaseCount('waitlist_entries', 5);

        $this->travel(61)->seconds();
        $this->post('/kabari', ['email' => 'a6@example.com', 'consent' => '1'])->assertSessionHasNoErrors();
    }

    public function test_a_full_day_answers_new_and_known_emails_alike(): void
    {
        $this->openWaitlist();
        WaitlistEntry::query()->insert(array_map(
            fn (int $i) => ['email' => "a{$i}@example.com", 'consented_at' => now()],
            range(1, WaitlistEntry::DAILY_LIMIT),
        ));

        foreach (['baru@example.com', 'a1@example.com'] as $email) {
            $this->post('/kabari', ['email' => $email, 'consent' => '1'])->assertSessionHasErrors('email');
        }
        $this->assertDatabaseCount('waitlist_entries', WaitlistEntry::DAILY_LIMIT);

        $this->travel(25)->hours();
        $this->post('/kabari', ['email' => 'baru@example.com', 'consent' => '1'])->assertSessionHasNoErrors();
    }

    public function test_it_is_closed_in_the_normal_store_and_without_a_contact_address(): void
    {
        Setting::put('contact', ['email' => 'toko@example.com', 'whatsapp' => null]);
        $this->assertClosed();

        config(['app.showcase' => true]);
        Setting::put('contact', ['email' => null, 'whatsapp' => null]);
        $this->assertClosed();
    }

    private function assertClosed(): void
    {
        $this->get('/kabari')->assertNotFound();
        $this->post('/kabari', ['email' => 'nama@example.com', 'consent' => '1'])->assertNotFound();
        $this->get('/privasi')->assertInertia(fn (Assert $page) => $page->where('waitlistOpen', false)->where('waitlistContact', null));
        $this->assertDatabaseEmpty('waitlist_entries');
    }

    public function test_the_privacy_page_says_where_to_ask_for_removal(): void
    {
        $this->openWaitlist();

        $this->get('/privasi')->assertInertia(fn (Assert $page) => $page->where('waitlistContact', 'toko@example.com'));
        $this->get('/pengiriman')->assertInertia(fn (Assert $page) => $page->where('waitlistContact', null));
    }

    public function test_postgres_hides_the_rows_even_from_a_role_that_may_read_the_table(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            $this->markTestSkipped('Row Level Security hanya ada di PostgreSQL.');
        }

        WaitlistEntry::query()->create(['email' => 'nama@example.com', 'consented_at' => now()]);
        DB::statement('create role uji_publik nologin');
        DB::statement('grant usage on schema public to uji_publik');
        DB::statement('grant select on waitlist_entries to uji_publik');
        DB::statement('set local role uji_publik');

        $seen = DB::table('waitlist_entries')->count();
        DB::statement('reset role');

        $this->assertSame(0, $seen);
        $this->assertDatabaseCount('waitlist_entries', 1);
    }
}
