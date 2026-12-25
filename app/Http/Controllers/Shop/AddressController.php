<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Http\Requests\Shop\AddressRequest;
use App\Http\Resources\Shop\AddressView;
use App\Models\Address;
use App\Models\User;
use App\Services\Shipping\ShippingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AddressController extends Controller
{
    private const MAX = 10;

    public function index(Request $request, ShippingService $shipping): Response
    {
        return Inertia::render('akun/alamat', ['addresses' => AddressView::list($request->user(), $shipping)]);
    }

    public function store(AddressRequest $request): RedirectResponse
    {
        if ($request->user()->addresses()->count() >= self::MAX) {
            throw ValidationException::withMessages(['label' => 'Paling banyak '.self::MAX.' alamat. Hapus yang tidak dipakai dulu.']);
        }

        return $this->save($request, new Address);
    }

    public function update(AddressRequest $request, int $address): RedirectResponse
    {
        return $this->save($request, $request->user()->addresses()->findOrFail($address));
    }

    public function destroy(Request $request, int $address): RedirectResponse
    {
        $user = $request->user();
        $user->addresses()->findOrFail($address)->delete();
        $this->keepOneMain($user);

        return back();
    }

    private function save(AddressRequest $request, Address $address): RedirectResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($request, $user, $address) {
            $user->addresses()->save($address->fill($request->addressData()));

            if ($address->is_main) {
                $user->addresses()->whereKeyNot($address->id)->update(['is_main' => false]);
            }

            $this->keepOneMain($user);
        });

        return back();
    }

    private function keepOneMain(User $user): void
    {
        if ($user->addresses()->where('is_main', true)->doesntExist()) {
            $user->addresses()->oldest('id')->limit(1)->update(['is_main' => true]);
        }
    }
}
