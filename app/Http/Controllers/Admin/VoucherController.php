<?php

namespace App\Http\Controllers\Admin;

use App\Enums\VoucherType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\VoucherRequest;
use App\Models\Voucher;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class VoucherController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/voucher', [
            'vouchers' => Voucher::query()->withCount('uses')->latest('id')->get()->map(fn (Voucher $voucher) => [
                ...$voucher->only(['id', 'code', 'value', 'max_discount', 'min_purchase', 'quota', 'is_active', 'uses_count']),
                'percent' => $voucher->type === VoucherType::Percent,
                'label' => $voucher->label(),
                'starts_on' => $voucher->starts_at?->timezone('Asia/Jakarta')->toDateString(),
                'ends_on' => $voucher->ends_at?->timezone('Asia/Jakarta')->toDateString(),
                'ended' => $voucher->ends_at?->isPast() ?? false,
            ]),
        ]);
    }

    public function store(VoucherRequest $request): RedirectResponse
    {
        Voucher::create($request->voucherData());

        return back();
    }

    public function update(VoucherRequest $request, Voucher $voucher): RedirectResponse
    {
        $voucher->update($request->voucherData());

        return back();
    }
}
