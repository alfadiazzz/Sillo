<?php

namespace Database\Seeders;

use App\Enums\TagType;
use App\Models\Perfume;
use App\Models\Setting;
use App\Models\Tag;
use App\Models\User;
use App\Services\Stock\BottleData;
use App\Services\Stock\StockService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Isi versi pamer: parfum asli tanpa harga beli, tanpa akun, dan dengan penjualan ditutup.
 */
class ShowcaseSeeder extends Seeder
{
    public function run(StockService $stock): void
    {
        if (! config()->boolean('app.showcase') || Perfume::query()->exists()) {
            throw new RuntimeException('Data pamer hanya untuk versi pamer yang databasenya masih kosong.');
        }

        // Riwayat stok harus punya pelaku. Kata sandinya acak dan halaman masuk tidak dibuka di versi pamer.
        $actor = User::query()->create(['name' => 'Sillo', 'email' => 'pamer@sillo.invalid', 'password' => Str::random(40)]);

        foreach (File::json(database_path('data/pamer.json')) as $row) {
            $perfume = Perfume::query()->create([...array_diff_key($row, array_flip(['prices', 'tags', 'bottles'])), 'is_visible' => true]);

            foreach ($row['prices'] as $size => $price) {
                $perfume->prices()->create(['size' => $size, 'price' => $price]);
            }

            foreach ($row['tags'] as [$type, $name]) {
                $perfume->tags()->attach(Tag::query()->firstOrCreate(['type' => TagType::from($type), 'name' => $name]));
            }

            foreach ($row['bottles'] as [$initial, $remaining]) {
                $stock->receiveBottle($perfume, new BottleData($initial, $remaining, 0), $actor);
            }
        }

        Setting::put('sales_closed', true);
    }
}
