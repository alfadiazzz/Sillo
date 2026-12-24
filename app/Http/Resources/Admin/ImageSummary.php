<?php

namespace App\Http\Resources\Admin;

use App\Models\PerfumeImage;
use Illuminate\Support\Facades\Storage;

final class ImageSummary
{
    /** @return array<string, mixed> */
    public static function make(PerfumeImage $image): array
    {
        return [
            'id' => $image->id,
            'alt' => $image->alt,
            'status' => $image->status,
            'width' => $image->width,
            'height' => $image->height,
            'sources' => array_map(fn (int $width) => [
                'width' => $width,
                'url' => Storage::disk('public')->url($image->pathFor($width)),
            ], $image->widths ?? []),
        ];
    }
}
