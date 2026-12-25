<?php

use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\LimitShowcase;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\ExceptionResponse;
use Inertia\Inertia;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['sidebar_state']);

        $middleware->preventRequestForgery(except: ['midtrans/notifikasi']);

        $middleware->alias(['admin' => EnsureAdmin::class]);

        $middleware->web(append: [
            SecurityHeaders::class,
            HandleInertiaRequests::class,
            LimitShowcase::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        Inertia::handleExceptionsUsing(function (ExceptionResponse $response) {
            $status = $response->statusCode();
            $handled = $status === 404 || (in_array($status, [500, 503], true) && ! config('app.debug'));

            return $handled && ! $response->request->expectsJson()
                ? $response->render('error', ['status' => $status])->withSharedData()
                : null;
        });
    })->create();
