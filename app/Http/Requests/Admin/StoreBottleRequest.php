<?php

namespace App\Http\Requests\Admin;

use App\Services\Stock\BottleData;
use App\Support\Volume;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreBottleRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'initial_volume' => ['bail', 'required', 'string', 'regex:'.Volume::PATTERN],
            'remaining' => ['bail', 'required', 'string', 'regex:'.Volume::PATTERN],
            'purchase_price' => ['required', 'integer', 'between:0,1000000000'],
            'batch_code' => ['nullable', 'string', 'max:60'],
        ];
    }

    /** @return list<callable(Validator): void> */
    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->hasAny(['initial_volume', 'remaining'])) {
                return;
            }

            $initial = Volume::parse($this->string('initial_volume')->value());

            if ($initial === 0) {
                $validator->errors()->add('initial_volume', 'Isi awal harus lebih dari 0 ml.');
            } elseif (Volume::parse($this->string('remaining')->value()) > $initial) {
                $validator->errors()->add('remaining', 'Sisa tidak boleh melebihi isi awal.');
            }
        }];
    }

    public function bottleData(): BottleData
    {
        return new BottleData(
            Volume::parse($this->validated('initial_volume')),
            Volume::parse($this->validated('remaining')),
            (int) $this->validated('purchase_price'),
            $this->validated('batch_code'),
        );
    }
}
