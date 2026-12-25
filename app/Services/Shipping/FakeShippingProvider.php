<?php

namespace App\Services\Shipping;

use App\Exceptions\ShippingUnavailableException;

/**
 * Pengganti RajaOngkir untuk komputer lokal dan tes. Tarif dan posisinya karangan.
 */
class FakeShippingProvider implements ShippingProvider
{
    private const DESTINATIONS = [
        [1, 'Coblong, Kota Bandung, Jawa Barat 40132', 'JAWA BARAT'],
        [2, 'Menteng, Jakarta Pusat, DKI Jakarta 10310', 'DKI JAKARTA'],
        [3, 'Gubeng, Kota Surabaya, Jawa Timur 60281', 'JAWA TIMUR'],
        [4, 'Depok, Sleman, DI Yogyakarta 55281', 'DI YOGYAKARTA'],
        [5, 'Denpasar Selatan, Kota Denpasar, Bali 80225', 'BALI'],
        [6, 'Abepura, Kota Jayapura, Papua 99351', 'PAPUA'],
    ];

    private const COSTS = ['jne' => 18_000, 'sicepat' => 19_000, 'jnt' => 20_000, 'anteraja' => 17_000];

    public bool $down = false;

    public int $calls = 0;

    public function destinations(string $search): array
    {
        $this->answer();

        return array_values(array_map(
            fn (array $row) => ['id' => $row[0], 'label' => $row[1], 'province' => $row[2]],
            array_filter(self::DESTINATIONS, fn (array $row) => stripos($row[1], $search) !== false),
        ));
    }

    public function rates(int $origin, int $destination, int $weight, array $couriers): array
    {
        $this->answer();
        $rates = [];

        foreach (Couriers::ALL as [$code, , $services]) {
            if (in_array($code, $couriers, true)) {
                $rates[] = ['courier' => $code, 'service' => $services[0], 'cost' => self::COSTS[$code], 'etd' => '2-3 day'];
                $rates[] = ['courier' => $code, 'service' => 'KARGO', 'cost' => 9_000, 'etd' => '7 day'];
            }
        }

        return $rates;
    }

    public function track(string $courier, string $trackingNumber, string $phoneEnd): array
    {
        $this->answer();

        return [
            ['text' => '[CONTOH] Tiba di gudang kota tujuan', 'at' => now()->timezone('Asia/Jakarta')->format('Y-m-d H:i')],
            ['text' => '[CONTOH] Diterima kurir', 'at' => now()->subHours(9)->timezone('Asia/Jakarta')->format('Y-m-d H:i')],
        ];
    }

    private function answer(): void
    {
        $this->calls++;

        if ($this->down) {
            throw new ShippingUnavailableException('Layanan tiruan sedang dimatikan.');
        }
    }
}
