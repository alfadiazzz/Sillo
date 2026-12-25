<?php

use App\Enums\UserRole;
use App\Http\Controllers\HomeController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', HomeController::class)->name('home');

Route::get('dashboard', fn (Request $request) => $request->user()?->role === UserRole::Admin
    ? to_route('admin.index')
    : Inertia::render('dashboard')
)->middleware(['auth', 'verified'])->name('dashboard');

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';
