<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ImageStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreImageRequest;
use App\Jobs\ProcessPerfumeImage;
use App\Models\Bottle;
use App\Models\Perfume;
use App\Models\PerfumeImage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ImageController extends Controller
{
    public function storeForPerfume(StoreImageRequest $request, Perfume $perfume): RedirectResponse
    {
        return $this->store($request, $perfume->id, null, "Foto botol {$perfume->name}");
    }

    public function storeForBottle(StoreImageRequest $request, Bottle $bottle): RedirectResponse
    {
        return $this->store($request, $bottle->perfume_id, $bottle->id, "Foto kode batch {$bottle->perfume?->name}");
    }

    public function destroy(PerfumeImage $image): RedirectResponse
    {
        $image->delete();
        Storage::disk('local')->delete($image->original_path);
        Storage::disk('public')->delete(array_map($image->pathFor(...), $image->widths ?? []));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Foto dihapus.']);

        return back();
    }

    private function store(StoreImageRequest $request, int $perfumeId, ?int $bottleId, string $defaultAlt): RedirectResponse
    {
        $image = (new PerfumeImage)->forceFill([
            'perfume_id' => $perfumeId,
            'bottle_id' => $bottleId,
            'key' => (string) Str::uuid(),
            'original_path' => $request->file('image')->store('foto-asli', 'local'),
            'alt' => $request->validated('alt') ?? $defaultAlt,
            'status' => ImageStatus::Pending,
        ]);
        $image->save();
        ProcessPerfumeImage::dispatch($image);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Foto diunggah dan sedang diproses.']);

        return back();
    }
}
