<?php

namespace App\Http\Middleware;

use App\Enums\OrderStatus;
use App\Enums\ReviewStatus;
use App\Models\Order;
use App\Models\Review;
use App\Models\Setting;
use App\Models\WaitlistEntry;
use App\Services\Checkout\Cart;
use App\Services\Orders\PourService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'siteUrl' => config('app.url'),
            'auth' => [
                'user' => $request->user(),
            ],
            'cartCount' => fn () => Cart::of($request)->count(),
            'salesClosed' => fn () => Setting::salesClosed(),
            'showcase' => config()->boolean('app.showcase'),
            'waitlistOpen' => fn () => WaitlistEntry::isOpen(),
            'adminCounts' => $request->routeIs('admin.*') ? fn () => [
                'orders' => Order::query()->whereIn('status', [OrderStatus::Paid, OrderStatus::Poured, OrderStatus::NeedsRefund])->count(),
                'pours' => PourService::waiting()->count(),
                'reviews' => Review::query()->where('status', ReviewStatus::Waiting)->count(),
            ] : null,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
