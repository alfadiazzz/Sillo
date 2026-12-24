<?php

namespace Tests\Feature\Admin;

use App\Enums\ImageStatus;
use App\Models\Bottle;
use App\Models\Perfume;
use App\Models\PerfumeImage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PerfumeImageTest extends TestCase
{
    use RefreshDatabase;

    private Perfume $perfume;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
        Storage::fake('local');
        $this->perfume = Perfume::factory()->create();
        $this->actingAs(User::factory()->admin()->create());
    }

    /**
     * Foto 1200 x 800 dengan catatan EXIF "putar 90 derajat", seperti foto tegak dari HP.
     */
    private function rotatedPhoto(): UploadedFile
    {
        $image = imagecreatetruecolor(1200, 800);
        ob_start();
        imagejpeg($image);
        $jpeg = (string) ob_get_clean();
        $tiff = "MM\0\x2A\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0\x06\0\0\0\0\0\0";
        $exif = "Exif\0\0".$tiff;

        return UploadedFile::fake()->createWithContent(
            'foto.jpg',
            substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($exif) + 2).$exif.substr($jpeg, 2),
        );
    }

    public function test_an_uploaded_photo_becomes_upright_webp_in_several_sizes(): void
    {
        $this->post(route('admin.perfumes.images.store', $this->perfume), ['image' => $this->rotatedPhoto()])
            ->assertSessionHasNoErrors();

        $image = PerfumeImage::sole();
        $this->assertSame(ImageStatus::Ready, $image->status);
        $this->assertSame([800, 1200], [$image->width, $image->height]);
        $this->assertSame([480, 800], $image->widths);

        foreach ([480 => 720, 800 => 1200] as $width => $height) {
            $file = Storage::disk('public')->get($image->pathFor($width));
            $info = getimagesizefromstring((string) $file);
            $this->assertSame([$width, $height, 'image/webp'], [$info[0], $info[1], $info['mime']]);
            $this->assertStringNotContainsString('Exif', (string) $file);
        }
        $this->assertCount(2, Storage::disk('public')->allFiles());
        Storage::disk('local')->assertExists($image->original_path);
    }

    public function test_files_that_are_not_photos_are_refused(): void
    {
        $files = [
            UploadedFile::fake()->createWithContent('foto.jpg', '<?php echo 1;'),
            UploadedFile::fake()->createWithContent('foto.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'),
            UploadedFile::fake()->image('foto.gif'),
        ];

        foreach ($files as $file) {
            $this->post(route('admin.perfumes.images.store', $this->perfume), ['image' => $file])->assertSessionHasErrors('image');
        }
        $this->assertSame(0, PerfumeImage::count());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_a_broken_photo_is_marked_as_failed(): void
    {
        $image = imagecreatetruecolor(600, 600);
        ob_start();
        imagepng($image);
        $png = substr((string) ob_get_clean(), 0, 60);

        $this->post(route('admin.perfumes.images.store', $this->perfume), [
            'image' => UploadedFile::fake()->createWithContent('foto.png', $png),
        ]);

        $this->assertSame(ImageStatus::Failed, PerfumeImage::sole()->status);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_a_batch_code_photo_belongs_to_its_bottle(): void
    {
        $bottle = Bottle::factory()->for($this->perfume)->create();

        $this->post(route('admin.bottles.images.store', $bottle), ['image' => UploadedFile::fake()->image('kode.jpg', 600, 400)])
            ->assertSessionHasNoErrors();

        $this->assertSame(1, $bottle->images()->count());
        $this->assertSame(0, $this->perfume->images()->count());
    }

    public function test_deleting_a_photo_removes_all_its_files(): void
    {
        $this->post(route('admin.perfumes.images.store', $this->perfume), ['image' => UploadedFile::fake()->image('a.jpg', 1000, 1000)]);

        $this->delete(route('admin.images.destroy', PerfumeImage::sole()))->assertSessionHasNoErrors();

        $this->assertSame(0, PerfumeImage::count());
        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }
}
