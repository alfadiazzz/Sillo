<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SettingsRequest;
use App\Models\Setting;
use App\Services\Shipping\Couriers;
use App\Services\Shipping\Provinces;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function edit(): Response
    {
        $keys = [
            'sales_closed', 'shrinkage', 'packaging_cost', 'weights', 'couriers', 'blocked_provinces',
            'payment_fees', 'contact', 'shipping_time', 'usage_estimates', 'has_example_values',
        ];
        /** @var array{label: string}|null $origin */
        $origin = Setting::read('origin');

        return Inertia::render('admin/pengaturan', [
            'settings' => [
                ...array_combine($keys, array_map(Setting::read(...), $keys)),
                'origin' => $origin['label'] ?? null,
            ],
            'couriers' => array_map(fn (array $courier) => $courier[1], Couriers::ALL),
            'provinces' => Provinces::ALL,
        ]);
    }

    public function update(SettingsRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request) {
            foreach ($request->settings() as $key => $value) {
                Setting::put($key, $value);
            }
        });
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengaturan disimpan.']);

        return back();
    }
}
