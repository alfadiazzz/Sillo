<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        abort_unless($user?->role === UserRole::Admin, 403);

        if (! $user->hasEnabledTwoFactorAuthentication()) {
            Inertia::flash('toast', ['type' => 'warning', 'message' => 'Aktifkan verifikasi dua langkah dulu untuk membuka halaman admin.']);

            return redirect()->route('security.edit');
        }

        return $next($request);
    }
}
