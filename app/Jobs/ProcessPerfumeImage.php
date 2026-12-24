<?php

namespace App\Jobs;

use App\Enums\ImageStatus;
use App\Models\PerfumeImage;
use GdImage;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\DeleteWhenMissingModels;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

/**
 * Mengubah foto asli menjadi WebP beberapa ukuran. Metadata foto, termasuk lokasi, ikut hilang.
 */
#[DeleteWhenMissingModels]
class ProcessPerfumeImage implements ShouldQueue
{
    use Queueable;

    private const WIDTHS = [480, 960, 1600];

    private const QUALITY = 82;

    public int $tries = 1;

    public function __construct(public PerfumeImage $image) {}

    public function handle(): void
    {
        // Foto 48 megapiksel butuh ratusan MB saat dibuka.
        ini_set('memory_limit', '1G');

        try {
            $this->convert();
        } catch (Throwable $e) {
            report($e);
            $this->image->forceFill(['status' => ImageStatus::Failed])->save();
        }
    }

    private function convert(): void
    {
        $path = Storage::disk('local')->path($this->image->original_path);
        $source = $this->open($path);
        $width = imagesx($source);
        $height = imagesy($source);
        $widths = array_values(array_filter(self::WIDTHS, fn (int $size) => $size < $width));

        if ($width <= max(self::WIDTHS)) {
            $widths[] = $width;
        }

        foreach ($widths as $size) {
            // Bukan IMG_BICUBIC: GD dari Homebrew menolaknya.
            $resized = imagescale($source, $size, max(1, (int) round($height * $size / $width)), IMG_CATMULLROM)
                ?: throw new RuntimeException('Foto gagal diperkecil.');
            imagepalettetotruecolor($resized);

            ob_start();
            $written = imagewebp($resized, null, self::QUALITY);
            $webp = (string) ob_get_clean();

            if (! $written || $webp === '') {
                throw new RuntimeException('Foto gagal disimpan sebagai WebP.');
            }

            Storage::disk('public')->put($this->image->pathFor($size), $webp);
        }

        $this->image->forceFill([
            'widths' => $widths,
            'width' => $width,
            'height' => $height,
            'status' => ImageStatus::Ready,
        ])->save();
    }

    private function open(string $path): GdImage
    {
        $image = @imagecreatefromstring((string) file_get_contents($path))
            ?: throw new RuntimeException('Foto tidak bisa dibuka.');

        $exif = function_exists('exif_read_data') ? @exif_read_data($path) : false;
        $degrees = match ($exif === false ? 1 : ($exif['Orientation'] ?? 1)) {
            3 => 180,
            6 => 270,
            8 => 90,
            default => 0,
        };

        return $degrees === 0 ? $image : (imagerotate($image, $degrees, 0) ?: $image);
    }
}
