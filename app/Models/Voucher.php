<?php

namespace App\Models;

use App\Enums\VoucherType;
use App\Support\Money;
use Database\Factories\VoucherFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property VoucherType $type
 * @property int $value
 * @property int|null $max_discount
 * @property int $min_purchase
 * @property int|null $quota
 * @property Carbon|null $starts_at
 * @property Carbon|null $ends_at
 * @property bool $is_active
 */
#[Fillable(['code', 'type', 'value', 'max_discount', 'min_purchase', 'quota', 'starts_at', 'ends_at', 'is_active'])]
class Voucher extends Model
{
    /** @use HasFactory<VoucherFactory> */
    use HasFactory;

    /** @var array<string, mixed> */
    protected $attributes = ['min_purchase' => 0, 'is_active' => true];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'type' => VoucherType::class,
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    /** @return HasMany<VoucherUse, $this> */
    public function uses(): HasMany
    {
        return $this->hasMany(VoucherUse::class);
    }

    /** Alasan voucher tidak bisa dipakai untuk belanjaan ini, atau null kalau bisa. */
    public function problem(int $subtotal): ?string
    {
        return match (true) {
            ! $this->is_active, $this->starts_at?->isFuture() === true => 'Voucher ini belum atau tidak berlaku.',
            $this->ends_at?->isPast() === true => 'Voucher ini sudah berakhir.',
            $subtotal < $this->min_purchase => 'Voucher ini untuk belanja minimal '.Money::format($this->min_purchase).'.',
            $this->quota !== null && $this->uses()->count() >= $this->quota => 'Kuota voucher ini sudah habis.',
            default => null,
        };
    }

    public function discountFor(int $subtotal): int
    {
        $discount = $this->type === VoucherType::Percent
            ? intdiv($subtotal * $this->value + 50, 100)
            : $this->value;

        return min($discount, $this->max_discount ?? $discount, $subtotal);
    }

    public function label(): string
    {
        return $this->type === VoucherType::Percent
            ? "{$this->value}%"
            : Money::format($this->value);
    }
}
