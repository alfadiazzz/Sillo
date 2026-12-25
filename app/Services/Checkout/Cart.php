<?php

namespace App\Services\Checkout;

use App\Enums\DecantSize;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Str;

/**
 * Isi keranjang, disimpan di cookie terenkripsi supaya tetap ada setelah sesi berakhir.
 * Harga di sini hanya untuk memberi tahu kalau harganya berubah, tidak pernah dipakai menghitung total.
 *
 * @phpstan-type Line array{perfume: int, size: int, quantity: int, price: int}
 * @phpstan-type Pack array{perfumes: list<int>, name: string|null, price: int}
 */
final class Cart
{
    public const COOKIE = 'keranjang';

    public const MAX_QUANTITY = 20;

    public const PACK_SIZE = 5;

    private const MAX_LINES = 20;

    private const MAX_PACKS = 5;

    private const MINUTES = 60 * 24 * 30;

    /** @var array<string, Line> */
    public array $lines = [];

    /** @var array<string, Pack> */
    public array $packs = [];

    public ?string $voucher = null;

    public static function of(Request $request): self
    {
        $cart = $request->attributes->get(self::class);

        if (! $cart instanceof self) {
            $cart = new self;
            $cookie = $request->cookie(self::COOKIE);
            $cart->load(is_string($cookie) ? json_decode($cookie, true) : null);
            $request->attributes->set(self::class, $cart);
        }

        return $cart;
    }

    /** @return bool false kalau keranjang sudah penuh */
    public function add(int $perfume, int $size, int $quantity, int $price): bool
    {
        $key = "{$perfume}-{$size}";

        if (! isset($this->lines[$key]) && count($this->lines) >= self::MAX_LINES) {
            return false;
        }

        $this->lines[$key] = [
            'perfume' => $perfume,
            'size' => $size,
            'quantity' => min(self::MAX_QUANTITY, ($this->lines[$key]['quantity'] ?? 0) + $quantity),
            'price' => $price,
        ];
        $this->save();

        return true;
    }

    /**
     * @param  list<int>  $perfumes
     * @return bool false kalau keranjang sudah penuh
     */
    public function addPack(array $perfumes, ?string $name, int $price): bool
    {
        if (count($this->packs) >= self::MAX_PACKS) {
            return false;
        }

        $this->packs['p'.Str::lower(Str::random(6))] = ['perfumes' => $perfumes, 'name' => $name, 'price' => $price];
        $this->save();

        return true;
    }

    public function setQuantity(string $key, int $quantity): void
    {
        if (isset($this->lines[$key])) {
            $this->lines[$key]['quantity'] = $quantity;
            $this->save();
        }
    }

    public function remove(string $key): void
    {
        unset($this->lines[$key], $this->packs[$key]);
        $this->save();
    }

    public function setVoucher(?string $code): void
    {
        $this->voucher = $code;
        $this->save();
    }

    public function clear(): void
    {
        [$this->lines, $this->packs, $this->voucher] = [[], [], null];
        $this->save();
    }

    public function isEmpty(): bool
    {
        return $this->lines === [] && $this->packs === [];
    }

    /** Jumlah decant. */
    public function count(): int
    {
        return array_sum(array_column($this->lines, 'quantity')) + count($this->packs) * self::PACK_SIZE;
    }

    /** Pembeli sudah melihat harga terbaru, jadi harga itu yang diingat. */
    public function acknowledge(Quote $quote): void
    {
        foreach ($quote->lines as $line) {
            if ($line->pack === null && isset($this->lines[$line->key])) {
                $this->lines[$line->key]['price'] = $line->price;
            }
        }

        foreach ($quote->packs as $key => $pack) {
            $this->packs[$key]['price'] = $pack['total'];
        }

        $this->save();
    }

    private function save(): void
    {
        Cookie::queue(self::COOKIE, (string) json_encode([
            'l' => array_map(array_values(...), array_values($this->lines)),
            'p' => array_map(array_values(...), $this->packs),
            'v' => $this->voucher,
        ]), self::MINUTES);
    }

    /** Cookie dari versi lama atau yang rusak dilewati per baris, bukan membuat halaman gagal. */
    private function load(mixed $data): void
    {
        $data = is_array($data) ? $data : [];

        foreach ((array) ($data['l'] ?? []) as $line) {
            if (is_array($line) && count($line) === 4 && array_filter($line, is_int(...)) === $line && DecantSize::tryFrom($line[1]) !== null) {
                [$perfume, $size, $quantity, $price] = $line;
                $this->lines["{$perfume}-{$size}"] = compact('perfume', 'size', 'quantity', 'price');
            }
        }

        foreach ((array) ($data['p'] ?? []) as $key => $pack) {
            [$ids, $name, $price] = is_array($pack) && count($pack) === 3 ? $pack : [[], null, 0];
            $perfumes = array_values(array_filter((array) $ids, is_int(...)));

            if (count($perfumes) === self::PACK_SIZE && is_int($price)) {
                $name = is_string($name) ? $name : null;
                $this->packs[(string) $key] = compact('perfumes', 'name', 'price');
            }
        }

        $voucher = $data['v'] ?? null;
        $this->voucher = is_string($voucher) ? $voucher : null;
    }
}
