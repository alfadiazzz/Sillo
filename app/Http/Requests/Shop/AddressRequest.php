<?php

namespace App\Http\Requests\Shop;

use App\Support\Destination;
use App\Support\Phone;
use Illuminate\Foundation\Http\FormRequest;

class AddressRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge(['phone' => Phone::normalize($this->string('phone')->value())]);
    }

    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'label' => ['required', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'regex:'.Phone::PATTERN],
            'address' => ['required', 'string', 'min:10', 'max:500'],
            'destination' => ['required', 'string', 'max:2000'],
            'is_main' => ['boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'phone.regex' => Phone::MESSAGE,
            'destination.required' => 'Cari dan pilih kecamatan atau kotamu.',
            'address.min' => 'Tulis jalan, nomor rumah, RT, dan RW.',
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return ['label' => 'nama alamat', 'name' => 'nama penerima', 'phone' => 'nomor HP', 'address' => 'alamat lengkap'];
    }

    /** @return array<string, mixed> */
    public function addressData(): array
    {
        $destination = Destination::open($this->validated('destination'));

        return [
            ...$this->safe(['label', 'name', 'phone', 'address']),
            'is_main' => $this->boolean('is_main'),
            'destination_id' => $destination['id'],
            'destination_label' => $destination['label'],
            'province' => $destination['province'],
        ];
    }
}
