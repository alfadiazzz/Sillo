<?php

use App\Enums\UserRole;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\Shop\CatalogController;
use App\Http\Controllers\Shop\PerfumeController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', HomeController::class)->name('home');
Route::get('koleksi', CatalogController::class)->name('catalog');
Route::get('parfum/{perfume:slug}', PerfumeController::class)->name('perfume');

Route::get('dashboard', fn (Request $request) => $request->user()?->role === UserRole::Admin
    ? to_route('admin.index')
    : Inertia::render('dashboard')
)->middleware(['auth', 'verified'])->name('dashboard');

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';

// Supaya alamat yang salah tetap melewati middleware web, jadi navigasinya tahu siapa yang masuk.
Route::fallback(fn () => abort(404));
