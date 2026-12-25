<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <meta name="theme-color" content="#14201c">

        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @if ($page['component'] === 'welcome')
            {{-- Animasi pembuka hanya sekali per sesi. Diputuskan sebelum halaman tergambar supaya tidak berkedip. --}}
            <script nonce="{{ Vite::cspNonce() }}">
                try {
                    if (!sessionStorage.getItem('pembuka')) {
                        sessionStorage.setItem('pembuka', '1');
                        document.documentElement.classList.add('putar-pembuka');
                    }
                } catch {}
            </script>
        @endif

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Sillo') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        @if ($page['component'] === 'welcome')
            <div class="pembuka" aria-hidden="true">{!! file_get_contents(base_path('docs/brand/svg/sillo-logo-untuk-latar-gelap.svg')) !!}</div>
        @endif
        <x-inertia::app />
    </body>
</html>
