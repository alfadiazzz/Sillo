<?php

namespace App\Http\Requests\Admin;

use App\Enums\VoucherType;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class VoucherRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge(['code' => Str::upper(trim($this->string('code')->value()))]);
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $percent = $this->boolean('percent');

        return [
            'code' => ['required', 'string', 'max:30', 'regex:/^[A-Z0-9]+$/', Rule::unique('vouchers')->ignore($this->route('voucher'))],
            'percent' => ['required', 'boolean'],
            'value' => ['required', 'integer', $percent ? 'between:1,100' : 'between:1,100000000'],
            'max_discount' => ['nullable', 'integer', 'between:1,100000000'],
            'min_purchase' => ['nullable', 'integer', 'between:0,100000000'],
            'quota' => ['nullable', 'integer', 'between:1,1000000'],
            'starts_on' => ['nullable', 'date_format:Y-m-d'],
            'ends_on' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:starts_on'],
            'is_active' => ['required', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['code.regex' => 'Pakai huruf dan angka saja, tanpa spasi.', 'code.unique' => 'Kode ini sudah dipakai.'];
    }

    /** @return array<string, mixed> */
    public function voucherData(): array
    {
        $data = $this->validated();
        $day = fn (?string $date) => $date === null ? null : CarbonImmutable::parse($date, 'Asia/Jakarta');

        return [
            'code' => $data['code'],
            'type' => $data['percent'] ? VoucherType::Percent : VoucherType::Amount,
            'value' => $data['value'],
            'max_discount' => $data['percent'] ? $data['max_discount'] ?? null : null,
            'min_purchase' => $data['min_purchase'] ?? 0,
            'quota' => $data['quota'] ?? null,
            'starts_at' => $day($data['starts_on'] ?? null)?->startOfDay()->utc(),
            'ends_at' => $day($data['ends_on'] ?? null)?->endOfDay()->utc(),
            'is_active' => $data['is_active'],
        ];
    }
}
