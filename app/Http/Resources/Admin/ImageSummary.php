<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\ImageSources;
use App\Models\PerfumeImage;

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
            'sources' => ImageSources::make($image),
        ];
    }
}
