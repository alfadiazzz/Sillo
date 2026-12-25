<?php

namespace App\Http\Requests\Admin;

use App\Enums\DecantSize;
use App\Enums\Gender;
use App\Enums\SceneIngredient;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class PerfumeRequest extends FormRequest
{
    private const VIDEO_HOSTS = ['tiktok.com', 'www.tiktok.com', 'youtube.com', 'www.youtube.com', 'youtu.be'];

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('scene_color'))) {
            $this->merge(['scene_color' => mb_strtolower($this->input('scene_color'))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $sizes = array_column(DecantSize::cases(), 'value');

        return [
            'name' => ['required', 'string', 'max:120'],
            'brand' => ['required', 'string', 'max:120'],
            'tagline' => ['nullable', 'string', 'max:160'],
            'gender' => ['required', Rule::enum(Gender::class)],
            'concentration' => ['nullable', 'string', 'max:120'],
            'release_year' => ['nullable', 'integer', 'between:1700,'.(now()->year + 1)],
            'top_notes' => ['nullable', 'string', 'max:255'],
            'middle_notes' => ['nullable', 'string', 'max:255'],
            'base_notes' => ['nullable', 'string', 'max:255'],
            'impression' => ['nullable', 'string', 'max:3000'],
            'best_for' => ['nullable', 'string', 'max:255'],
            'longevity' => ['nullable', 'string', 'max:255'],
            'official_video_url' => ['nullable', 'url:https', 'max:255', function (string $attribute, mixed $value, callable $fail) {
                if (! in_array(parse_url((string) $value, PHP_URL_HOST), self::VIDEO_HOSTS, true)) {
                    $fail('Pakai tautan TikTok atau YouTube.');
                }
            }],
            'notes_source_url' => ['nullable', 'url:https', 'max:255'],
            'is_visible' => ['required', 'boolean'],
            'scene_color' => ['nullable', 'string', 'regex:/^#[0-9a-f]{6}$/'],
            'scene_ingredients' => ['nullable', 'array'],
            'scene_ingredients.*' => ['distinct', Rule::enum(SceneIngredient::class)],
            'prices' => ['present', 'array:'.implode(',', $sizes)],
            'prices.*' => ['nullable', 'integer', 'between:1,100000000'],
            'tags' => ['present', 'array'],
            'tags.*' => ['integer', Rule::exists('tags', 'id')],
        ];
    }

    /** @return list<callable(Validator): void> */
    public function after(): array
    {
        return [function (Validator $validator) {
            if ($this->boolean('is_visible') && array_filter((array) $this->input('prices')) === []) {
                $validator->errors()->add('is_visible', 'Isi minimal satu harga sebelum parfum ditampilkan di toko.');
            }
        }];
    }

    /** @return array<string, mixed> */
    public function perfumeData(): array
    {
        return Arr::except($this->validated(), ['prices', 'tags']);
    }

    /** @return array<int, int> ukuran ke harga, hanya ukuran yang dijual */
    public function prices(): array
    {
        return array_map(intval(...), array_filter($this->validated('prices')));
    }
}
