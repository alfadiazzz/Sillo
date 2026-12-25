<?php

namespace App\Services\Shipping;

use App\Exceptions\ShippingUnavailableException;

/**
 * @phpstan-type Destination array{id: int, label: string, province: string}
 * @phpstan-type RawRate array{courier: string, service: string, cost: int, etd: string}
 * @phpstan-type Step array{text: string, at: string}
 */
interface ShippingProvider
{
    /**
     * @return list<Destination>
     *
     * @throws ShippingUnavailableException
     */
    public function destinations(string $search): array;

    /**
     * @param  list<string>  $couriers  kode kurir
     * @return list<RawRate>
     *
     * @throws ShippingUnavailableException
     */
    public function rates(int $origin, int $destination, int $weight, array $couriers): array;

    /**
     * @param  string  $phoneEnd  lima angka terakhir nomor HP penerima
     * @return list<Step> posisi paket, yang terbaru lebih dulu
     *
     * @throws ShippingUnavailableException
     */
    public function track(string $courier, string $trackingNumber, string $phoneEnd): array;
}
