<?php

namespace App\Services\Checkout;

final readonly class CheckoutData
{
    /** @param  array{id: int, label: string, province: string}  $destination */
    public function __construct(
        public string $key,
        public string $name,
        public string $email,
        public string $phone,
        public string $address,
        public ?string $addressNote,
        public array $destination,
        public string $courier,
        public int $expectedTotal,
        public ?int $userId,
    ) {}
}
