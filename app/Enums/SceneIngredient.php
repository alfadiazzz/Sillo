<?php

namespace App\Enums;

/**
 * Bahan yang punya model 3D. Nilainya sama dengan nama benda di docs/brand/3d/bahan.glb.
 */
enum SceneIngredient: string
{
    case Orange = 'jeruk';
    case Lemon = 'lemon';
    case Bergamot = 'bergamot';
    case Cinnamon = 'kayu-manis';
    case Neroli = 'neroli';
    case Cedarwood = 'cedarwood';
    case BlackTea = 'teh-hitam';

    public function label(): string
    {
        return ucfirst(str_replace('-', ' ', $this->value));
    }

    /** @return list<array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $item) => ['value' => $item->value, 'label' => $item->label()], self::cases());
    }
}
