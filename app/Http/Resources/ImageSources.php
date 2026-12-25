<?php

namespace App\Http\Resources;

use App\Models\PerfumeImage;
use Illuminate\Support\Facades\Storage;

final class ImageSources
{
    /** @return list<array{width: int, url: string}> */
    public static function make(PerfumeImage $image): array
    {
        return array_map(fn (int $width) => [
            'width' => $width,
            'url' => Storage::disk('public')->url($image->pathFor($width)),
        ], $image->widths ?? []);
    }
}
