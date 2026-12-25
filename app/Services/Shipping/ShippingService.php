<?php

namespace App\Services\Shipping;

use App\Exceptions\ShippingUnavailableException;
use App\Models\Order;
use App\Models\Setting;
use App\Services\Checkout\Quote;
use App\Services\Checkout\QuoteLine;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * Tujuan, tarif, dan posisi paket menurut pengaturan toko. Jawaban RajaOngkir disimpan sementara
 * karena kuota hariannya kecil. Kegagalan selalu berupa ShippingUnavailableException, tidak pernah tarif Rp0.
 *
 * @phpstan-import-type Destination from ShippingProvider
 * @phpstan-import-type Step from ShippingProvider
 *
 * @phpstan-type Rate array{key: string, name: string, cost: int, etd: string}
 */
class ShippingService
{
    public function __construct(private readonly ShippingProvider $provider) {}

    /** @return list<Destination> */
    public function destinations(string $search): array
    {
        $search = mb_strtolower(trim((string) preg_replace('/\s+/', ' ', $search)));

        return Cache::remember('tujuan:'.md5($search), now()->addDays(7), fn () => $this->provider->destinations($search));
    }

    public function serves(string $province): bool
    {
        $blocked = array_map(Provinces::normalize(...), (array) Setting::read('blocked_provinces'));

        return ! in_array(Provinces::normalize($province), $blocked, true);
    }

    /** Berat paket dalam gram. */
    public function weigh(Quote $quote): int
    {
        /** @var array<array-key, int|null> $weights */
        $weights = Setting::read('weights');
        $needed = ['box', ...array_unique(array_map(fn (QuoteLine $line) => (string) $line->size, $quote->lines))];

        foreach ($needed as $key) {
            if (! ($weights[$key] ?? null)) {
                throw $this->notConfigured('berat paket');
            }
        }

        return (int) $weights['box'] + array_sum(array_map(
            fn (QuoteLine $line) => (int) $weights[(string) $line->size] * $line->quantity,
            $quote->lines,
        ));
    }

    /**
     * Tarif dari kurir yang dinyalakan admin, yang termurah lebih dulu.
     *
     * @return list<Rate>
     */
    public function rates(int $destination, int $weight): array
    {
        /** @var array{id: int, label: string}|null $origin */
        $origin = Setting::read('origin');
        $enabled = array_values(array_intersect(array_keys(Couriers::ALL), (array) Setting::read('couriers')));

        if ($origin === null) {
            throw $this->notConfigured('kota asal');
        }

        if ($enabled === []) {
            throw $this->notConfigured('kurir');
        }

        $couriers = array_values(array_unique(array_map(fn (string $key) => Couriers::ALL[$key][0], $enabled)));
        $raw = Cache::remember(
            'ongkir:'.md5((string) json_encode([$origin['id'], $destination, $weight, $couriers])),
            now()->addDay(),
            fn () => $this->provider->rates($origin['id'], $destination, $weight, $couriers) ?: throw new ShippingUnavailableException('Tidak ada tarif untuk tujuan ini.'),
        );
        $rates = [];

        foreach ($raw as $rate) {
            $key = Couriers::find($rate['courier'], $rate['service']);

            if ($key !== null && in_array($key, $enabled, true) && $rate['cost'] > 0 && $rate['cost'] < ($rates[$key]['cost'] ?? PHP_INT_MAX)) {
                $rates[$key] = ['key' => $key, 'name' => Couriers::name($key), 'cost' => $rate['cost'], 'etd' => $this->days($rate['etd'])];
            }
        }

        usort($rates, fn (array $a, array $b) => $a['cost'] <=> $b['cost']);

        return $rates ?: throw new ShippingUnavailableException('Kurir yang aktif tidak melayani tujuan ini.');
    }

    /** @return list<Step>|null null kalau posisi paket belum bisa dicek */
    public function track(Order $order): ?array
    {
        $shipment = $order->shipment;

        if ($shipment === null) {
            return null;
        }

        try {
            return Cache::remember("resi:{$shipment->id}:{$shipment->tracking_number}", now()->addHours(3), fn () => $this->provider->track(
                explode(':', $shipment->courier)[0],
                $shipment->tracking_number,
                substr($order->phone, -5),
            ));
        } catch (ShippingUnavailableException $e) {
            Log::warning($e->getMessage());

            return null;
        }
    }

    /** "2-3 day" menjadi "2 sampai 3 hari". */
    private function days(string $etd): string
    {
        preg_match_all('/\d+/', $etd, $numbers);
        $numbers = array_values(array_unique($numbers[0]));

        return $numbers === [] ? '' : implode(' sampai ', array_slice($numbers, 0, 2)).' hari';
    }

    private function notConfigured(string $what): ShippingUnavailableException
    {
        Log::error("Ongkir tidak bisa dihitung karena {$what} belum diisi di pengaturan.");

        return new ShippingUnavailableException("Pengaturan {$what} belum diisi.");
    }
}
