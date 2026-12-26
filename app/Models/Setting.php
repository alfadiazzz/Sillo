<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $key
 * @property mixed $value
 */
#[Fillable(['key', 'value'])]
class Setting extends Model
{
    protected $primaryKey = 'key';

    protected $keyType = 'string';

    public $incrementing = false;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['value' => 'json'];
    }

    private const DEFAULTS = [
        'shrinkage' => 3,
        'packaging_cost' => 3000,
        'weights' => ['20' => null, '50' => null, '100' => null, 'box' => null],
        'origin' => null,
        'couriers' => [],
        'blocked_provinces' => [],
        // Persen disimpan per sepuluh ribu, jadi 0,7% sama dengan 70.
        'payment_fees' => ['qris' => 70, 'gopay' => 200, 'transfer' => 4000],
        'contact' => ['email' => null, 'whatsapp' => null],
        // Tulisan pemilik tentang berapa lama sampai paket diserahkan ke kurir. Kosong berarti tidak ditampilkan.
        'shipping_time' => '',
        'usage_estimates' => [],
        'pack_discount' => 0,
        'sales_closed' => false,
        'has_example_values' => false,
    ];

    public static function read(string $key): mixed
    {
        return static::query()->find($key)->value ?? self::DEFAULTS[$key];
    }

    public static function put(string $key, mixed $value): void
    {
        static::query()->updateOrCreate(['key' => $key], ['value' => $value]);
    }

    /**
     * Volume yang hilang saat menuang satu decant, dalam persepuluh ml.
     */
    public static function shrinkage(): int
    {
        return (int) self::read('shrinkage');
    }

    /**
     * Perkiraan pemakaian per ukuran yang ditulis pemilik. Kosong berarti tidak ditampilkan.
     *
     * @return array<int|string, string>
     */
    public static function usageEstimates(): array
    {
        return (array) self::read('usage_estimates');
    }

    public static function salesClosed(): bool
    {
        return config()->boolean('app.showcase') || self::read('sales_closed');
    }
}
