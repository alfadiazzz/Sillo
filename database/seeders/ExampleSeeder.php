<?php

namespace Database\Seeders;

use App\Enums\TagType;
use App\Enums\UserRole;
use App\Models\Perfume;
use App\Models\Tag;
use App\Models\User;
use App\Services\Stock\BottleData;
use App\Services\Stock\StockService;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Data karangan untuk mencoba aplikasi di komputer sendiri.
 */
class ExampleSeeder extends Seeder
{
    /** nama, karakter, aroma, suasana, kegunaan, harga 2/5/10 ml, isi awal dan sisa per botol (ml) */
    private const PERFUMES = [
        ['Kayu Senja', 'Kayu hangat yang tenang.', 'Kayu', 'Tenang', 'Santai', [38_000, 85_000, 160_000], [[100, 40]]],
        ['Hujan Pertama', 'Segar seperti tanah basah.', 'Segar', 'Tenang', 'Kerja', [42_000, 95_000, 180_000], [[100, 85]]],
        ['Teh Melati', 'Teh ringan dengan bunga putih.', 'Bunga', 'Lembut', 'Kerja', [35_000, 78_000, 148_000], [[100, 55], [50, 50]]],
        ['Kopi Pagi', 'Kopi pahit, sedikit manis.', 'Manis', 'Hangat', 'Santai', [40_000, 90_000, 170_000], [[100, 25]]],
        ['Jeruk Bali', 'Jeruk segar yang tidak tajam.', 'Segar', 'Ceria', 'Olahraga', [45_000, 99_000, null], [[50, 4]]],
        ['Garam Laut', 'Asin, bersih, dan terang.', 'Segar', 'Ceria', 'Santai', [39_000, 88_000, 165_000], [[100, 0]]],
    ];

    /** Warna cairan dan bahan untuk adegan beranda, menurut urutan parfum di atas. */
    private const SCENES = [
        0 => ['#8a4a16', ['cedarwood', 'kayu-manis']],
        1 => ['#c9b45a', ['bergamot', 'lemon']],
        2 => ['#c98a2e', ['neroli', 'teh-hitam']],
    ];

    public function run(StockService $stock): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Data contoh hanya boleh dipasang di komputer lokal.');
        }

        $admin = User::query()->where('role', UserRole::Admin)->first()
            ?? throw new RuntimeException('Buat admin dulu dengan: php artisan sillo:make-admin email-kamu');

        foreach (self::PERFUMES as $i => [$name, $tagline, $scent, $mood, $occasion, $prices, $bottles]) {
            $perfume = Perfume::firstOrCreate(['slug' => 'contoh-'.($i + 1)], [
                'name' => "[CONTOH] {$name}",
                'brand' => 'Merek Contoh',
                'tagline' => $tagline,
                'is_visible' => true,
                'impression' => $i === 0 ? '[CONTOH] Kesan pribadimu tentang parfum ini tampil di sini, dengan bahasamu sendiri.' : null,
                'scene_color' => self::SCENES[$i][0] ?? null,
                'scene_ingredients' => self::SCENES[$i][1] ?? null,
            ]);

            if (! $perfume->wasRecentlyCreated) {
                continue;
            }

            foreach (array_filter(array_combine([20, 50, 100], $prices)) as $size => $price) {
                $perfume->prices()->create(['size' => $size, 'price' => $price]);
            }

            $perfume->tags()->attach([
                Tag::firstOrCreate(['type' => TagType::Scent, 'name' => $scent])->id,
                Tag::firstOrCreate(['type' => TagType::Mood, 'name' => $mood])->id,
                Tag::firstOrCreate(['type' => TagType::Occasion, 'name' => $occasion])->id,
            ]);

            foreach ($bottles as [$initial, $remaining]) {
                $stock->receiveBottle($perfume, new BottleData($initial * 10, $remaining * 10, 1_200_000, 'CONTOH'), $admin);
            }
        }
    }
}
