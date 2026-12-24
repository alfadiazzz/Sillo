<?php

namespace Tests\Unit;

use App\Support\Volume;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class VolumeTest extends TestCase
{
    #[DataProvider('valid')]
    public function test_ml_text_becomes_tenths(string $text, int $tenths): void
    {
        $this->assertSame($tenths, Volume::parse($text));
    }

    /** @return array<string, array{string, int}> */
    public static function valid(): array
    {
        return ['bulat' => ['100', 1000], 'koma' => ['52,5', 525], 'titik' => ['0.3', 3], 'nol' => ['0', 0]];
    }

    #[DataProvider('invalid')]
    public function test_unclear_input_is_refused(string $text): void
    {
        $this->expectException(InvalidArgumentException::class);
        Volume::parse($text);
    }

    /** @return array<string, array{string}> */
    public static function invalid(): array
    {
        return ['dua desimal' => ['5,25'], 'minus' => ['-5'], 'huruf' => ['5ml'], 'eksponen' => ['1e3'], 'kosong' => ['']];
    }
}
