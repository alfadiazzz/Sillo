<?php

namespace Database\Seeders;

use App\Enums\TagType;
use App\Enums\UserRole;
use App\Enums\VoucherType;
use App\Models\Perfume;
use App\Models\Setting;
use App\Models\Tag;
use App\Models\User;
use App\Models\Voucher;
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

    /** Top, middle, base notes dan waktu pakai, menurut urutan parfum di atas. */
    private const DETAILS = [
        ['Bergamot, lada hitam', 'Cedarwood, kayu manis', 'Sandalwood, amber', 'Malam hari, cuaca sejuk'],
        ['Bergamot, lemon', 'Daun hijau, melati', 'Tanah basah, musk', 'Pagi sampai siang, kerja'],
        ['Neroli, lemon', 'Melati, teh hitam', 'Musk, cedarwood', 'Siang hari, kerja'],
        ['Kopi, kapulaga', 'Karamel, kayu manis', 'Vanila, tonka bean', 'Sore sampai malam, santai'],
        ['Jeruk bali, bergamot', 'Neroli, daun hijau', 'Musk, cedarwood', 'Siang hari, olahraga'],
        ['Garam laut, lemon', 'Lavender, sage', 'Musk, driftwood', 'Siang hari, santai'],
    ];

    public function run(StockService $stock): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Data contoh hanya boleh dipasang di komputer lokal.');
        }

        $admin = User::query()->where('role', UserRole::Admin)->first()
            ?? throw new RuntimeException('Buat admin dulu dengan: php artisan sillo:make-admin email-kamu');

        // Tanpa nilai ini ongkir belum bisa dihitung. Pengaturan yang sudah diisi pemilik tidak ditimpa.
        // 17620 adalah nomor Menteng di RajaOngkir asli, supaya ongkirnya tetap benar setelah kunci diisi.
        foreach ([
            'weights' => ['20' => 15, '50' => 25, '100' => 40, 'box' => 100],
            'origin' => ['id' => 17620, 'label' => '[CONTOH] Menteng, Jakarta Pusat, DKI Jakarta 10310'],
            'couriers' => ['jne:REG', 'sicepat:REG'],
            'pack_discount' => 10,
        ] as $key => $value) {
            if (Setting::query()->find($key) === null) {
                Setting::put($key, $value);
                Setting::put('has_example_values', true);
            }
        }

        Voucher::query()->firstOrCreate(['code' => 'CONTOH10'], [
            'type' => VoucherType::Percent,
            'value' => 10,
            'quota' => 50,
            'is_active' => true,
        ]);

        foreach (self::PERFUMES as $i => [$name, $tagline, $scent, $mood, $occasion, $prices, $bottles]) {
            $perfume = Perfume::firstOrCreate(['slug' => 'contoh-'.($i + 1)], [
                'name' => "[CONTOH] {$name}",
                'brand' => 'Merek Contoh',
                'tagline' => $tagline,
                'is_visible' => true,
                'impression' => $i === 0 ? '[CONTOH] Rangkuman ulasan pembeli tentang parfum ini tampil di sini.' : null,
                ...array_combine(['top_notes', 'middle_notes', 'base_notes', 'best_for'], self::DETAILS[$i]),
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
