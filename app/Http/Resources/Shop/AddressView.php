<?php

namespace App\Http\Resources\Shop;

use App\Models\Address;
use App\Models\User;
use App\Services\Shipping\ShippingService;
use App\Support\Destination;

final class AddressView
{
    /** @return list<array<string, mixed>> */
    public static function list(User $user, ShippingService $shipping): array
    {
        return array_values($user->addresses()->orderByDesc('is_main')->orderBy('id')->get()->map(fn (Address $address) => [
            ...$address->only(['id', 'label', 'name', 'phone', 'address', 'is_main']),
            'place' => [
                'label' => $address->destination_label,
                'token' => Destination::seal([
                    'id' => $address->destination_id,
                    'label' => $address->destination_label,
                    'province' => $address->province,
                ]),
                'served' => $shipping->serves($address->province),
            ],
        ])->all());
    }
}
