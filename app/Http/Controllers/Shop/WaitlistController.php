<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\WaitlistEntry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class WaitlistController extends Controller
{
    public function show(): Response
    {
        abort_unless(WaitlistEntry::isOpen(), 404);

        return Inertia::render('kabari');
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless(WaitlistEntry::isOpen(), 404);

        // Dihitung di sini, bukan di middleware, supaya pesannya tampil di formulir.
        if (! RateLimiter::attempt('waitlist:'.$request->ip(), 5, fn () => true)) {
            throw ValidationException::withMessages(['email' => 'Terlalu banyak percobaan. Coba lagi satu menit lagi.']);
        }

        $data = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'consent' => ['accepted'],
        ], ['consent.accepted' => 'Centang dulu supaya kami boleh menyimpan emailmu.']);

        // Kolom ini tidak terlihat orang, jadi hanya bot yang mengisinya.
        if ($request->filled('catatan')) {
            return to_route('waitlist.show');
        }

        // Diperiksa sebelum mencari emailnya, supaya jawabannya tidak membocorkan siapa yang sudah terdaftar.
        if (WaitlistEntry::isFull()) {
            throw ValidationException::withMessages(['email' => 'Pendaftaran hari ini sudah penuh. Coba lagi besok.']);
        }

        WaitlistEntry::query()->createOrFirst(['email' => Str::lower($data['email'])], ['consented_at' => now()]);

        return to_route('waitlist.show');
    }
}
