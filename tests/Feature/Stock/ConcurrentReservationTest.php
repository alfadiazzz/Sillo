<?php

namespace Tests\Feature\Stock;

use App\Models\Bottle;
use App\Models\Order;
use App\Models\Perfume;
use App\Models\Setting;
use App\Models\Voucher;
use App\Models\VoucherUse;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class ConcurrentReservationTest extends TestCase
{
    use DatabaseTruncation;

    private const ROUNDS = 20;

    protected function tearDown(): void
    {
        // Data di tes ini benar-benar tersimpan, jadi dibersihkan supaya tidak mengganggu tes lain.
        $this->truncateDatabaseTables();

        parent::tearDown();
    }

    public function test_only_one_of_two_simultaneous_buyers_gets_the_last_decant(): void
    {
        $this->assertContains(
            DB::connection()->getDriverName(),
            ['mysql', 'mariadb', 'pgsql'],
            'Tes ini wajib memakai MySQL, MariaDB, atau PostgreSQL karena menguji penguncian baris.',
        );

        $bottles = [];
        $orders = ['a' => [], 'b' => []];

        for ($i = 0; $i < self::ROUNDS; $i++) {
            $perfume = Perfume::factory()->create();
            $bottles[] = Bottle::factory()->for($perfume)->free(53)->create();
            $orders['a'][] = Order::factory()->withItem($perfume, 50)->create()->id;
            $orders['b'][] = Order::factory()->withItem($perfume, 50)->create()->id;
        }

        [$first, $second] = $this->race($orders['a'], $orders['b']);

        for ($i = 0; $i < self::ROUNDS; $i++) {
            $outcome = [$first[$i], $second[$i]];
            sort($outcome);
            $this->assertSame(['berhasil', 'habis'], $outcome, 'Giliran '.($i + 1));
            $this->assertSame(53, $bottles[$i]->refresh()->reserved);
            $this->assertSame(1, $bottles[$i]->allocations()->count());
        }
    }

    public function test_the_last_voucher_use_goes_to_one_of_two_simultaneous_checkouts(): void
    {
        Setting::put('weights', ['20' => 10, '50' => 15, '100' => 25, 'box' => 100]);
        Setting::put('origin', ['id' => 2, 'label' => 'Menteng, Jakarta Pusat']);
        Setting::put('couriers', ['jne:REG']);
        $jobs = [];

        for ($i = 0; $i < self::ROUNDS; $i++) {
            $perfume = Perfume::factory()->create();
            $perfume->prices()->create(['size' => 50, 'price' => 50_000]);
            Bottle::factory()->for($perfume)->create();
            $jobs[] = 'voucher:'.Voucher::factory()->create(['code' => "BALAP{$i}", 'value' => 10, 'quota' => 1])->code.":{$perfume->id}";
        }

        [$first, $second] = $this->race($jobs, $jobs);

        for ($i = 0; $i < self::ROUNDS; $i++) {
            $outcome = [$first[$i], $second[$i]];
            sort($outcome);
            $this->assertSame(['berhasil', 'habis'], $outcome, 'Giliran '.($i + 1));
        }

        $this->assertSame([self::ROUNDS, self::ROUNDS], [VoucherUse::count(), Order::count()]);
    }

    /**
     * @param  list<int|string>  $a
     * @param  list<int|string>  $b
     * @return array{list<string>, list<string>}
     */
    private function race(array $a, array $b): array
    {
        $dir = sys_get_temp_dir().'/sillo-'.uniqid();
        File::makeDirectory($dir);
        $worker = base_path('tests/Support/reserve-worker.php');

        try {
            $processes = [
                new Process([PHP_BINARY, $worker, $dir, 'a', 'b', ...array_map(strval(...), $a)]),
                new Process([PHP_BINARY, $worker, $dir, 'b', 'a', ...array_map(strval(...), $b)]),
            ];
            array_walk($processes, fn (Process $process) => $process->start());
            $results = [];

            foreach ($processes as $process) {
                $process->wait();
                $this->assertTrue($process->isSuccessful(), $process->getErrorOutput().$process->getOutput());
                $results[] = json_decode($process->getOutput(), true, flags: JSON_THROW_ON_ERROR);
            }

            return $results;
        } finally {
            File::deleteDirectory($dir);
        }
    }
}
