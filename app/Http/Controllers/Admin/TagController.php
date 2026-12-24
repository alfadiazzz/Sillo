<?php

namespace App\Http\Controllers\Admin;

use App\Enums\TagType;
use App\Http\Controllers\Controller;
use App\Models\Tag;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TagController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/tags/index', [
            'tags' => Tag::query()->withCount('perfumes')->orderBy('name')->get()
                ->map(fn (Tag $tag) => $tag->only(['id', 'type', 'name', 'perfumes_count'])),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Tag::create($request->validate([
            'type' => ['required', Rule::enum(TagType::class)],
            'name' => [
                'required', 'string', 'max:60',
                Rule::unique('tags')->where('type', $request->string('type')->value()),
            ],
        ]));

        return back();
    }

    public function destroy(Tag $tag): RedirectResponse
    {
        if ($tag->perfumes()->exists()) {
            throw ValidationException::withMessages(['tag' => "Tag {$tag->name} masih dipakai, jadi belum bisa dihapus."]);
        }

        $tag->delete();

        return back();
    }
}
