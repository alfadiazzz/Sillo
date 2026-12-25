<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Carbon\CarbonImmutable;
use Database\Factories\OrderFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property int $id
 * @property string $number
 * @property string|null $checkout_key
 * @property int|null $user_id
 * @property OrderStatus $status
 * @property string $name
 * @property string $email
 * @property string $phone
 * @property string|null $address
 * @property string|null $address_note
 * @property int|null $destination_id
 * @property string $destination_label
 * @property string|null $courier kode kurir dan layanan, misalnya "jne:REG"
 * @property string|null $courier_name
 * @property string|null $courier_etd
 * @property int $weight gram
 * @property int $items_total
 * @property int $pack_discount
 * @property int $voucher_discount
 * @property string|null $voucher_code
 * @property int $shipping_cost
 * @property int $total
 * @property int $payment_fee
 * @property string|null $admin_note
 * @property CarbonImmutable|null $expires_at
 * @property CarbonImmutable|null $paid_at
 * @property CarbonImmutable|null $shipped_at
 * @property CarbonImmutable $created_at
 */
class Order extends Model
{
    /** @use HasFactory<OrderFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'expires_at' => 'datetime',
            'paid_at' => 'datetime',
            'shipped_at' => 'datetime',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'number';
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<OrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /** @return HasManyThrough<BottleAllocation, OrderItem, $this> */
    public function allocations(): HasManyThrough
    {
        return $this->hasManyThrough(BottleAllocation::class, OrderItem::class);
    }

    /** @return HasMany<OrderStatusChange, $this> */
    public function statusChanges(): HasMany
    {
        return $this->hasMany(OrderStatusChange::class);
    }

    /** @return HasMany<Review, $this> */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    /**
     * Parfum di pesanan ini yang belum diulas.
     *
     * @return list<array{slug: string, name: string}>
     */
    public function unreviewed(): array
    {
        $this->loadMissing(['items.perfume', 'reviews']);

        return array_values($this->items->pluck('perfume')->filter()->unique('id')
            ->whereNotIn('id', $this->reviews->pluck('perfume_id'))
            ->map(fn (Perfume $perfume) => ['slug' => $perfume->slug, 'name' => $perfume->name])
            ->all());
    }

    /** @return HasOne<Payment, $this> */
    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class);
    }

    /** @return HasOne<Shipment, $this> */
    public function shipment(): HasOne
    {
        return $this->hasOne(Shipment::class);
    }

    /** @return HasOne<VoucherUse, $this> */
    public function voucherUse(): HasOne
    {
        return $this->hasOne(VoucherUse::class);
    }
}
