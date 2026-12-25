<?php

namespace App\Support;

/**
 * Pemutar resmi TikTok dan YouTube untuk tautan video merek.
 */
final class BrandVideo
{
    /**
     * @return array{url: string, provider: string, embed: string|null, portrait: bool}|null
     */
    public static function make(?string $url): ?array
    {
        if (blank($url)) {
            return null;
        }

        $host = (string) parse_url($url, PHP_URL_HOST);
        $path = (string) parse_url($url, PHP_URL_PATH);

        if (str_ends_with($host, 'tiktok.com')) {
            // https://developers.tiktok.com/doc/embed-player
            $embed = preg_match('#/video/(\d+)#', $path, $match) === 1
                ? "https://www.tiktok.com/player/v1/{$match[1]}"
                : null;

            return ['url' => $url, 'provider' => 'TikTok', 'embed' => $embed, 'portrait' => true];
        }

        parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
        $id = $query['v'] ?? basename($path);

        return [
            'url' => $url,
            'provider' => 'YouTube',
            'embed' => is_string($id) && preg_match('/^[\w-]{11}$/', $id) === 1
                ? "https://www.youtube-nocookie.com/embed/{$id}"
                : null,
            'portrait' => str_starts_with($path, '/shorts/'),
        ];
    }
}
