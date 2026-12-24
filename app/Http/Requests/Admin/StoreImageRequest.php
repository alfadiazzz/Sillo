<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreImageRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'image' => [
                'bail', 'required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:12288',
                Rule::dimensions()->minWidth(400)->minHeight(400)->maxWidth(8000)->maxHeight(8000),
            ],
            'alt' => ['nullable', 'string', 'max:160'],
        ];
    }
}
