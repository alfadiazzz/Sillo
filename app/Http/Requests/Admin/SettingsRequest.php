<?php

namespace App\Http\Requests\Admin;

use App\Services\Shipping\Couriers;
use App\Services\Shipping\Provinces;
use App\Support\Destination;
use App\Support\Phone;
use App\Support\Volume;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SettingsRequest extends FormRequest
{
    private const PERCENT = 'regex:/^\d{1,2}([.,]\d{1,2})?$/';

    protected function prepareForValidation(): void
    {
        if ($this->filled('contact.whatsapp')) {
            $this->merge(['contact' => [
                ...(array) $this->input('contact'),
                'whatsapp' => Phone::normalize($this->string('contact.whatsapp')->value()),
            ]]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'sales_closed' => ['required', 'boolean'],
            'shrinkage' => ['required', 'string', 'regex:'.Volume::PATTERN],
            'packaging_cost' => ['required', 'integer', 'between:0,1000000'],
            'weights' => ['required', 'array:20,50,100,box'],
            'weights.*' => ['nullable', 'integer', 'between:1,10000'],
            'origin' => ['nullable', 'string', 'max:2000'],
            'couriers' => ['present', 'array'],
            'couriers.*' => [Rule::in(array_keys(Couriers::ALL))],
            'blocked_provinces' => ['present', 'array'],
            'blocked_provinces.*' => [Rule::in(Provinces::ALL)],
            'payment_fees' => ['required', 'array:qris,gopay,transfer'],
            'payment_fees.qris' => ['required', 'string', self::PERCENT],
            'payment_fees.gopay' => ['required', 'string', self::PERCENT],
            'payment_fees.transfer' => ['required', 'integer', 'between:0,100000'],
            'contact' => ['present', 'array:email,whatsapp'],
            'contact.email' => ['nullable', 'email', 'max:255'],
            'contact.whatsapp' => ['nullable', 'regex:'.Phone::PATTERN],
            'shipping_time' => ['nullable', 'string', 'max:300'],
            'usage_estimates' => ['present', 'array:20,50,100'],
            'usage_estimates.*' => ['nullable', 'string', 'max:80'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'contact.whatsapp.regex' => Phone::MESSAGE,
            'payment_fees.qris.regex' => 'Tulis persennya, misalnya 0,7.',
            'payment_fees.gopay.regex' => 'Tulis persennya, misalnya 2.',
            'shrinkage.regex' => 'Tulis dalam ml dengan satu angka di belakang koma, misalnya 0,3.',
        ];
    }

    /** @return array<string, mixed> nilai siap simpan. Kota asal yang tidak diganti tidak ikut. */
    public function settings(): array
    {
        $data = $this->validated();
        $fees = $data['payment_fees'];
        $percent = fn (string $text): int => (int) round((float) str_replace(',', '.', $text) * 100);

        return [
            'sales_closed' => (bool) $data['sales_closed'],
            'shrinkage' => Volume::parse($data['shrinkage']),
            'packaging_cost' => (int) $data['packaging_cost'],
            'weights' => array_map(fn (mixed $gram) => $gram === null ? null : (int) $gram, $data['weights']),
            'couriers' => array_values($data['couriers']),
            'blocked_provinces' => array_values($data['blocked_provinces']),
            'payment_fees' => [
                'qris' => $percent($fees['qris']),
                'gopay' => $percent($fees['gopay']),
                'transfer' => (int) $fees['transfer'],
            ],
            'contact' => ['email' => $data['contact']['email'] ?? null, 'whatsapp' => $data['contact']['whatsapp'] ?? null],
            'shipping_time' => $data['shipping_time'] ?? '',
            'usage_estimates' => array_filter($data['usage_estimates']),
            ...($data['origin'] ?? null) === null ? [] : ['origin' => Destination::open($data['origin'], 'origin')],
            'has_example_values' => false,
        ];
    }
}
