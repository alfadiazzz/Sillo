<?php

namespace App\Services\Shipping;

use App\Exceptions\ShippingUnavailableException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/**
 * RajaOngkir V2 dari Komerce. https://rajaongkir.com/docs/shipping-cost
 */
class RajaOngkirProvider implements ShippingProvider
{
    private const URL = 'https://rajaongkir.komerce.id/api/v1';

    public function __construct(private readonly string $key) {}

    public function destinations(string $search): array
    {
        $rows = $this->send(fn (PendingRequest $http) => $http->get('destination/domestic-destination', [
            'search' => $search, 'limit' => 20, 'offset' => 0,
        ]), emptyWhenNotFound: true);

        return array_values(array_map(fn (array $row) => [
            'id' => (int) $row['id'],
            'label' => (string) $row['label'],
            'province' => (string) ($row['province_name'] ?? ''),
        ], array_filter($rows, fn (mixed $row) => is_array($row) && isset($row['id'], $row['label']))));
    }

    public function rates(int $origin, int $destination, int $weight, array $couriers): array
    {
        $rows = $this->send(fn (PendingRequest $http) => $http->asForm()->post('calculate/domestic-cost', [
            'origin' => $origin,
            'destination' => $destination,
            'weight' => $weight,
            'courier' => implode(':', $couriers),
            'price' => 'lowest',
        ]));

        return array_values(array_map(fn (array $row) => [
            'courier' => (string) $row['code'],
            'service' => (string) $row['service'],
            'cost' => (int) $row['cost'],
            'etd' => (string) ($row['etd'] ?? ''),
        ], array_filter($rows, fn (mixed $row) => is_array($row) && isset($row['code'], $row['service'], $row['cost']))));
    }

    public function track(string $courier, string $trackingNumber, string $phoneEnd): array
    {
        $data = $this->send(fn (PendingRequest $http) => $http->asForm()->post('track/waybill', [
            'awb' => $trackingNumber, 'courier' => $courier, 'last_phone_number' => $phoneEnd,
        ]));
        $steps = array_values(array_map(fn (array $row) => [
            'text' => (string) ($row['manifest_description'] ?? ''),
            'at' => trim(($row['manifest_date'] ?? '').' '.($row['manifest_time'] ?? '')),
        ], array_filter((array) ($data['manifest'] ?? []), is_array(...))));
        usort($steps, fn (array $a, array $b) => $b['at'] <=> $a['at']);

        return $steps;
    }

    /**
     * @param  callable(PendingRequest): mixed  $request
     * @return array<array-key, mixed>
     */
    private function send(callable $request, bool $emptyWhenNotFound = false): array
    {
        try {
            /** @var Response $response */
            $response = $request(Http::baseUrl(self::URL)->withHeader('key', $this->key)->acceptJson()->connectTimeout(5)->timeout(10));
        } catch (ConnectionException $e) {
            throw new ShippingUnavailableException('RajaOngkir tidak bisa dihubungi.', previous: $e);
        }

        // Alamat yang tidak ditemukan dibalas dengan 404. Halaman 404 biasa tidak punya kode di isinya.
        if ($emptyWhenNotFound && $response->notFound() && $response->json('meta.code') === 404) {
            return [];
        }

        if ($response->failed()) {
            throw new ShippingUnavailableException("RajaOngkir menolak permintaan dengan kode {$response->status()}.");
        }

        return (array) $response->json('data');
    }
}
