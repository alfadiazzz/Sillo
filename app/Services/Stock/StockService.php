<?php

namespace App\Services\Stock;

use App\Enums\AllocationStatus;
use App\Enums\BottleStatus;
use App\Enums\DecantSize;
use App\Enums\StockMovementType;
use App\Exceptions\InsufficientStockException;
use App\Exceptions\StockAdjustmentException;
use App\Models\Bottle;
use App\Models\BottleAllocation;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Perfume;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use LogicException;

/**
 * Satu-satunya pintu perubahan volume botol. Semua volume dalam persepuluh ml.
 *
 * Urutan kunci selalu pesanan dulu, lalu botol menurut id. Di dalam transaksi, pembacaan biasa
 * baru dilakukan setelah semua kunci didapat, supaya datanya tidak berasal dari snapshot lama.
 */
class StockService
{
    private const ATTEMPTS = 3;

    public function receiveBottle(Perfume $perfume, BottleData $data, User $actor): Bottle
    {
        if ($data->initialVolume <= 0 || $data->remaining < 0 || $data->remaining > $data->initialVolume) {
            throw new InvalidArgumentException('Sisa botol harus di antara 0 dan isi awal.');
        }

        return DB::transaction(function () use ($perfume, $data, $actor) {
            $bottle = new Bottle;
            $bottle->forceFill([
                'perfume_id' => $perfume->id,
                'initial_volume' => $data->initialVolume,
                'remaining' => 0,
                'reserved' => 0,
                'purchase_price' => $data->purchasePrice,
                'batch_code' => $data->batchCode,
                'status' => BottleStatus::Active,
            ]);

            $this->move($bottle, StockMovementType::Received, $data->remaining, 0, actor: $actor);

            return $bottle;
        });
    }

    public function availableDecants(int $perfumeId, int $size): int
    {
        return $this->availability([$perfumeId])[$perfumeId][$size];
    }

    /**
     * Jumlah decant yang tersedia per parfum dan ukuran, dihitung per botol.
     *
     * @param  array<int>  $perfumeIds
     * @return array<int, array<int, int>>
     */
    public function availability(array $perfumeIds): array
    {
        $shrinkage = Setting::shrinkage();
        $bottles = Bottle::query()
            ->whereIn('perfume_id', $perfumeIds)
            ->where('status', BottleStatus::Active)
            ->get(['perfume_id', 'remaining', 'reserved'])
            ->groupBy('perfume_id');

        $result = [];

        foreach ($perfumeIds as $id) {
            foreach (DecantSize::cases() as $size) {
                $result[$id][$size->value] = (int) $bottles->get($id, collect())
                    ->sum(fn (Bottle $bottle) => intdiv($bottle->free, $size->value + $shrinkage));
            }
        }

        return $result;
    }

    /**
     * Permintaan yang tidak muat kalau semuanya dibeli bersama, dengan cara pilih botol yang sama
     * seperti `reserve`. Hanya perkiraan untuk keranjang, tanpa kunci dan tanpa menahan stok.
     *
     * @template TKey of array-key
     *
     * @param  array<TKey, array{perfume: int, size: int, quantity: int}>  $wants
     * @return list<TKey>
     */
    public function shortages(array $wants): array
    {
        $shrinkage = Setting::shrinkage();
        $bottles = Bottle::query()
            ->whereIn('perfume_id', array_column($wants, 'perfume'))
            ->where('status', BottleStatus::Active)
            ->get();
        $short = [];

        foreach (collect($wants)->sortByDesc('size') as $key => $want) {
            for ($i = 0; $i < $want['quantity']; $i++) {
                $volume = $want['size'] + $shrinkage;
                $bottle = $this->pick($bottles->toBase(), $want['perfume'], $volume);

                if ($bottle === null) {
                    $short[] = $key;
                    break;
                }

                $bottle->reserved += $volume;
            }
        }

        return $short;
    }

    /**
     * Menahan ml untuk semua item pesanan, atau tidak sama sekali.
     * Memanggilnya lagi untuk pesanan yang masih tertahan tidak mengubah apa pun.
     *
     * @throws InsufficientStockException
     */
    public function reserve(Order $order): void
    {
        $shrinkage = Setting::shrinkage();
        $packaging = (int) Setting::read('packaging_cost');
        $decants = $this->decantsOf($order);
        $bottleIds = Bottle::query()
            ->whereIn('perfume_id', $decants->pluck('perfume_id')->unique())
            ->where('status', BottleStatus::Active)
            ->pluck('id');

        DB::transaction(function () use ($order, $shrinkage, $packaging, $decants, $bottleIds) {
            $this->lockOrder($order->id);
            $bottles = $this->lockBottles($bottleIds)
                ->filter(fn (Bottle $bottle) => $bottle->status === BottleStatus::Active);

            if ($order->allocations()->where('bottle_allocations.status', '!=', AllocationStatus::Released)->exists()) {
                return;
            }

            foreach ($decants as $item) {
                $volume = $item->size + $shrinkage;
                $bottle = $this->pick($bottles, $item->perfume_id, $volume)
                    ?? throw new InsufficientStockException($item->perfume_id, $item->size);

                (new BottleAllocation)->forceFill([
                    'order_item_id' => $item->id,
                    'bottle_id' => $bottle->id,
                    'size' => $item->size,
                    'shrinkage' => $shrinkage,
                    'cost' => (int) round($volume * $bottle->purchase_price / $bottle->initial_volume) + $packaging,
                    'status' => AllocationStatus::Reserved,
                ])->save();

                $this->move($bottle, StockMovementType::Reserved, 0, $volume, $item->id);
            }
        }, self::ATTEMPTS);
    }

    /**
     * Melepas ml yang belum dituang. Decant yang sudah dituang tetap mengurangi isi botol.
     */
    public function release(Order $order): void
    {
        $bottleIds = $order->allocations()->pluck('bottle_id');

        DB::transaction(function () use ($order, $bottleIds) {
            $this->lockOrder($order->id);
            $bottles = $this->lockBottles($bottleIds);

            $allocations = $order->allocations()
                ->where('bottle_allocations.status', AllocationStatus::Reserved)
                ->get();

            foreach ($allocations as $allocation) {
                $bottle = $bottles->get($allocation->bottle_id)
                    ?? throw new LogicException('Pesanan berubah saat stoknya dilepas. Coba lagi.');

                $allocation->forceFill(['status' => AllocationStatus::Released])->save();
                $this->move($bottle, StockMovementType::Released, 0, -$allocation->volume, $allocation->order_item_id);
            }
        }, self::ATTEMPTS);
    }

    /**
     * Mencatat satu decant sudah dituang.
     *
     * @return bool false jika decant ini sudah pernah dituang
     */
    public function pour(BottleAllocation $allocation, User $actor): bool
    {
        $orderId = OrderItem::query()->findOrFail($allocation->order_item_id)->order_id;

        return DB::transaction(function () use ($allocation, $actor, $orderId) {
            $this->lockOrder($orderId);
            $bottle = $this->lockBottles(collect([$allocation->bottle_id]))->firstOrFail();
            $current = BottleAllocation::query()->findOrFail($allocation->id);

            if ($current->status === AllocationStatus::Poured) {
                return false;
            }

            if ($current->status === AllocationStatus::Released) {
                throw new LogicException('Decant ini sudah dilepas dan tidak bisa dituang.');
            }

            $current->forceFill(['status' => AllocationStatus::Poured, 'poured_at' => now()])->save();
            $this->move($bottle, StockMovementType::Poured, -$current->volume, -$current->volume, $current->order_item_id, $actor);

            return true;
        }, self::ATTEMPTS);
    }

    /**
     * Koreksi manual, misalnya tumpah atau selisih ukur.
     *
     * @throws StockAdjustmentException
     */
    public function adjust(Bottle $bottle, int $delta, string $reason, User $actor): void
    {
        $reason = trim($reason);

        if ($reason === '') {
            throw new StockAdjustmentException('Alasan koreksi wajib diisi.');
        }

        if ($delta === 0) {
            throw new StockAdjustmentException('Koreksi tidak mengubah isi botol.');
        }

        DB::transaction(function () use ($bottle, $delta, $reason, $actor) {
            $locked = $this->lockBottles(collect([$bottle->id]))->firstOrFail();
            $remaining = $locked->remaining + $delta;

            if ($remaining > $locked->initial_volume) {
                throw new StockAdjustmentException('Sisa tidak boleh melebihi isi awal botol.');
            }

            if ($remaining < 0) {
                throw new StockAdjustmentException('Sisa botol tidak boleh kurang dari nol.');
            }

            if ($remaining < $locked->reserved) {
                throw new StockAdjustmentException(
                    'Sisa botol akan kurang dari yang sudah dipesan. Selesaikan pesanan terdampak dulu.',
                    $this->orderNumbersHolding($locked),
                );
            }

            $this->move($locked, StockMovementType::Adjusted, $delta, 0, reason: $reason, actor: $actor);
        }, self::ATTEMPTS);
    }

    /**
     * Setiap decant sebagai satu baris, yang terbesar lebih dulu.
     *
     * @return Collection<int, OrderItem>
     */
    private function decantsOf(Order $order): Collection
    {
        return $order->items()->orderByDesc('size')->orderBy('id')->get()
            ->flatMap(fn (OrderItem $item) => array_fill(0, $item->quantity, $item))
            ->values()
            ->toBase();
    }

    /**
     * Botol dengan volume bebas paling kecil yang masih cukup, supaya botol lama habis dulu.
     *
     * @param  Collection<int, Bottle>  $bottles
     */
    private function pick(Collection $bottles, int $perfumeId, int $volume): ?Bottle
    {
        return $bottles
            ->filter(fn (Bottle $bottle) => $bottle->perfume_id === $perfumeId && $bottle->free >= $volume)
            ->sortBy([['free', 'asc'], ['id', 'asc']])
            ->first();
    }

    private function lockOrder(int $id): void
    {
        Order::query()->lockForUpdate()->findOrFail($id);
    }

    /**
     * Dikunci satu per satu lewat primary key, supaya urutannya tidak ditentukan indeks lain.
     *
     * @param  Collection<int, int>  $ids
     * @return Collection<int, Bottle>
     */
    private function lockBottles(Collection $ids): Collection
    {
        return $ids->unique()->sort()->values()
            ->map(fn (int $id) => Bottle::query()->lockForUpdate()->findOrFail($id))
            ->keyBy('id');
    }

    private function move(
        Bottle $bottle,
        StockMovementType $type,
        int $remainingDelta,
        int $reservedDelta,
        ?int $orderItemId = null,
        ?User $actor = null,
        ?string $reason = null,
    ): void {
        $bottle->forceFill([
            'remaining' => $bottle->remaining + $remainingDelta,
            'reserved' => $bottle->reserved + $reservedDelta,
        ])->save();

        (new StockMovement)->forceFill([
            'bottle_id' => $bottle->id,
            'type' => $type,
            'remaining_delta' => $remainingDelta,
            'reserved_delta' => $reservedDelta,
            'remaining_after' => $bottle->remaining,
            'reserved_after' => $bottle->reserved,
            'reason' => $reason,
            'order_item_id' => $orderItemId,
            'user_id' => $actor?->id,
        ])->save();
    }

    /** @return list<string> */
    private function orderNumbersHolding(Bottle $bottle): array
    {
        return array_values(Order::query()
            ->whereHas('items.allocations', fn ($query) => $query
                ->where('bottle_id', $bottle->id)
                ->where('status', AllocationStatus::Reserved))
            ->orderBy('id')
            ->get()
            ->map(fn (Order $order) => $order->number)
            ->all());
    }
}
