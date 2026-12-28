<?php

namespace Tests\Feature\Orders;

use App\Exceptions\ShippingUnavailableException;
use App\Services\Shipping\RajaOngkirProvider;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class RajaOngkirTest extends TestCase
{
    public function test_an_unknown_destination_is_an_empty_result(): void
    {
        Http::fake(['*' => Http::response([
            'meta' => ['message' => 'Domestic Destinations Data not found', 'code' => 404, 'status' => 'error'],
            'data' => null,
        ], 404)]);

        $this->assertSame([], (new RajaOngkirProvider('kunci'))->destinations('zzzz'));
    }

    public function test_a_404_that_is_not_from_the_api_is_still_a_failure(): void
    {
        Http::fake(['*' => Http::response('<html>Not Found</html>', 404)]);

        $this->expectException(ShippingUnavailableException::class);
        (new RajaOngkirProvider('kunci'))->destinations('bandung');
    }

    public function test_destinations_use_the_documented_columns(): void
    {
        Http::fake(['*' => Http::response(['meta' => ['code' => 200], 'data' => [[
            'id' => 4944,
            'label' => 'DAGO, COBLONG, BANDUNG, JAWA BARAT, 40135',
            'province_name' => 'JAWA BARAT',
            'city_name' => 'BANDUNG',
            'district_name' => 'COBLONG',
            'subdistrict_name' => 'DAGO',
            'zip_code' => '40135',
        ]]])]);

        $this->assertSame(
            [['id' => 4944, 'label' => 'DAGO, COBLONG, BANDUNG, JAWA BARAT, 40135', 'province' => 'JAWA BARAT']],
            (new RajaOngkirProvider('kunci'))->destinations('dago'),
        );
        Http::assertSent(fn (Request $request) => $request->hasHeader('key', 'kunci') && $request['search'] === 'dago');
    }

    public function test_several_couriers_are_separated_by_a_colon(): void
    {
        Http::fake(['*' => Http::response(['meta' => ['code' => 200], 'data' => [
            ['name' => 'JNE', 'code' => 'jne', 'service' => 'REG', 'description' => 'Layanan Reguler', 'cost' => 18000, 'etd' => '2-3 day'],
        ]])]);

        $this->assertSame(
            [['courier' => 'jne', 'service' => 'REG', 'cost' => 18_000, 'etd' => '2-3 day']],
            (new RajaOngkirProvider('kunci'))->rates(1, 2, 200, ['jne', 'sicepat']),
        );
        Http::assertSent(fn (Request $request) => $request->isForm() && $request['courier'] === 'jne:sicepat');
    }
}
