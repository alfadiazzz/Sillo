<?php

namespace App\Http\Requests\Admin;

use App\Support\Volume;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdjustBottleRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'direction' => ['required', Rule::in(['kurang', 'tambah'])],
            'amount' => ['required', 'string', 'regex:'.Volume::PATTERN],
            'reason' => ['required', 'string', 'max:255'],
        ];
    }

    public function delta(): int
    {
        $amount = Volume::parse($this->validated('amount'));

        return $this->validated('direction') === 'kurang' ? -$amount : $amount;
    }
}
