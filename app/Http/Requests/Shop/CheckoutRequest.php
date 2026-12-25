<?php

namespace App\Http\Requests\Shop;

use App\Services\Checkout\CheckoutData;
use App\Support\Destination;
use App\Support\Phone;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class CheckoutRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => Str::lower(trim($this->string('email')->value())),
            'phone' => Phone::normalize($this->string('phone')->value()),
        ]);
    }

    /** @return array<string, list<ValidationRule|string>> */
    public function rules(): array
    {
        return [
            'checkout_key' => ['required', 'uuid'],
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'regex:'.Phone::PATTERN],
            'address' => ['required', 'string', 'min:10', 'max:500'],
            'address_note' => ['nullable', 'string', 'max:200'],
            'destination' => ['required', 'string', 'max:2000'],
            'courier' => ['required', 'string', 'max:40'],
            'total' => ['required', 'integer'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'phone.regex' => Phone::MESSAGE,
            'destination.required' => 'Cari dan pilih kecamatan atau kotamu.',
            'courier.required' => 'Pilih kurirnya dulu.',
            'address.min' => 'Tulis jalan, nomor rumah, RT, dan RW.',
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return ['name' => 'nama penerima', 'phone' => 'nomor HP', 'address' => 'alamat lengkap', 'address_note' => 'patokan'];
    }

    public function checkoutData(): CheckoutData
    {
        return new CheckoutData(
            key: $this->validated('checkout_key'),
            name: $this->validated('name'),
            email: $this->validated('email'),
            phone: $this->validated('phone'),
            address: $this->validated('address'),
            addressNote: $this->validated('address_note'),
            destination: Destination::open($this->validated('destination')),
            courier: $this->validated('courier'),
            expectedTotal: (int) $this->validated('total'),
            userId: $this->user()?->id,
        );
    }
}
