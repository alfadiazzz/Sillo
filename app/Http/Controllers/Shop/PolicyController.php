<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Inertia\Inertia;
use Inertia\Response;

class PolicyController extends Controller
{
    public function __invoke(string $page): Response
    {
        return Inertia::render('kebijakan', [
            'page' => $page,
            'shippingTime' => Setting::read('shipping_time'),
        ]);
    }
}
