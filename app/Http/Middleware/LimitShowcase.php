<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Versi pamer tidak punya database tetap, jadi akun, pesanan, dan admin tidak dibuka.
 */
class LimitShowcase
{
    /** Hanya halaman yang tidak menyimpan apa pun di server. Keranjang tersimpan di cookie. */
    private const OPEN = ['home', 'catalog', 'perfume', 'policy.*', 'sitemap', 'robots', 'quiz.*', 'pack.*', 'cart.*'];

    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        if (! config()->boolean('app.showcase')) {
            return $next($request);
        }

        $response = $request->routeIs(...self::OPEN) || $request->route()?->isFallback
            ? $next($request)
            : Inertia::render('error', ['status' => 423])->toResponse($request)->setStatusCode(423);

        // Alamatnya sementara, jadi jangan sampai masuk Google.
        $response->headers->set('X-Robots-Tag', 'noindex');

        return $response;
    }
}
