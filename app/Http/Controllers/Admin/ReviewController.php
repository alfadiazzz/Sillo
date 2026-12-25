<?php

namespace App\Http\Controllers\Admin;

use App\Enums\RejectReason;
use App\Enums\ReviewStatus;
use App\Http\Controllers\Controller;
use App\Models\Review;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function index(Request $request): Response
    {
        $status = ReviewStatus::tryFrom($request->string('status')->value()) ?? ReviewStatus::Waiting;

        return Inertia::render('admin/ulasan', [
            'status' => $status,
            'waiting' => Review::query()->where('status', ReviewStatus::Waiting)->count(),
            'reviews' => Review::query()->where('status', $status)->with(['perfume', 'order.items'])->latest('id')
                ->simplePaginate(25)->withQueryString()
                ->through(fn (Review $review) => [
                    ...$review->only(['id', 'name', 'rating', 'body', 'reject_reason', 'created_at']),
                    'sizes' => $review->sizes(),
                    'number' => $review->order?->number,
                    'perfume' => [
                        'name' => $review->perfume->name ?? '',
                        'brand' => $review->perfume->brand ?? '',
                        'color' => $review->perfume?->scene_color,
                    ],
                ]),
        ]);
    }

    public function update(Request $request, Review $review): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::enum(ReviewStatus::class)->except(ReviewStatus::Waiting)],
            'reject_reason' => ['nullable', 'required_if:status,'.ReviewStatus::Rejected->value, Rule::enum(RejectReason::class)],
        ], ['reject_reason.required_if' => 'Pilih alasannya dulu.']);

        $review->update([
            'status' => $data['status'],
            'reject_reason' => $data['status'] === ReviewStatus::Rejected->value ? $data['reject_reason'] : null,
        ]);

        return back();
    }
}
