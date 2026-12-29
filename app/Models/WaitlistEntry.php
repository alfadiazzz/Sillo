<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Email pengunjung versi pamer yang minta dikabari saat toko dibuka.
 *
 * @property int $id
 * @property string $email
 * @property CarbonImmutable $consented_at
 */
#[Fillable(['email', 'consented_at'])]
class WaitlistEntry extends Model
{
    /** Batas pendaftar baru dalam 24 jam, supaya bot tidak memenuhi database. */
    public const DAILY_LIMIT = 200;

    public $timestamps = false;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['consented_at' => 'immutable_datetime'];
    }

    /** Alamat untuk minta datanya dihapus. Selama kosong, daftar tunggunya tidak dibuka. */
    public static function contact(): ?string
    {
        return config()->boolean('app.showcase') ? (Setting::read('contact')['email'] ?? null) : null;
    }

    public static function isOpen(): bool
    {
        return filled(self::contact());
    }

    public static function isFull(): bool
    {
        return static::query()->where('consented_at', '>', now()->subDay())->count() >= self::DAILY_LIMIT;
    }
}
