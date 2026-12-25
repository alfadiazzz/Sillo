<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Perfume;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    private const PAGES = ['home', 'catalog', 'quiz.show', 'pack.show', 'policy.shipping', 'policy.returns', 'policy.privacy'];

    /** Halaman pribadi dan halaman yang isinya tergantung pengunjung. */
    private const PRIVATE = ['/admin', '/akun', '/checkout', '/dashboard', '/keranjang', '/kuis/hasil', '/pesanan', '/settings'];

    public function sitemap(): Response
    {
        return response()->view('sitemap', [
            'pages' => array_map(fn (string $name) => route($name), self::PAGES),
            'perfumes' => Perfume::query()->where('is_visible', true)->orderBy('id')->get(['slug', 'updated_at']),
        ])->header('Content-Type', 'application/xml');
    }

    public function robots(): Response
    {
        $lines = ['User-agent: *', ...array_map(fn (string $path) => "Disallow: {$path}", self::PRIVATE), '', 'Sitemap: '.route('sitemap')];

        return response(implode("\n", $lines)."\n")->header('Content-Type', 'text/plain');
    }
}
