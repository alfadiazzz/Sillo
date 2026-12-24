<?php

namespace Tests\Feature;

use App\Models\Bottle;
use App\Models\Perfume;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

class ExampleDataTest extends TestCase
{
    use RefreshDatabase;

    public function test_example_data_is_marked_and_has_stock_history(): void
    {
        User::factory()->admin()->create();
        $this->seed(DatabaseSeeder::class);

        $this->assertGreaterThan(3, Perfume::count());
        Perfume::all()->each(fn (Perfume $perfume) => $this->assertStringStartsWith('[CONTOH]', $perfume->name));
        Bottle::all()->each(fn (Bottle $bottle) => $this->assertSame($bottle->remaining, (int) $bottle->movements()->sum('remaining_delta')));
    }

    public function test_example_data_is_refused_outside_local(): void
    {
        User::factory()->admin()->create();
        $this->app['env'] = 'production';

        try {
            (new DatabaseSeeder)->setContainer($this->app)->run();
            $this->fail('Data contoh seharusnya ditolak.');
        } catch (RuntimeException) {
            $this->assertSame(0, Perfume::count());
        }
    }
}
