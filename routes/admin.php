<?php

use App\Http\Controllers\Admin\BottleController;
use App\Http\Controllers\Admin\ImageController;
use App\Http\Controllers\Admin\PerfumeController;
use App\Http\Controllers\Admin\TagController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', fn () => to_route('admin.perfumes.index'))->name('index');

    Route::resource('perfumes', PerfumeController::class)->except(['show', 'destroy']);
    Route::post('perfumes/{perfume}/images', [ImageController::class, 'storeForPerfume'])->name('perfumes.images.store');

    Route::get('perfumes/{perfume}/bottles/create', [BottleController::class, 'create'])->name('bottles.create');
    Route::post('perfumes/{perfume}/bottles', [BottleController::class, 'store'])->name('bottles.store');
    Route::get('bottles/{bottle}', [BottleController::class, 'show'])->name('bottles.show');
    Route::patch('bottles/{bottle}', [BottleController::class, 'update'])->name('bottles.update');
    Route::post('bottles/{bottle}/adjustments', [BottleController::class, 'adjust'])->name('bottles.adjust');
    Route::post('bottles/{bottle}/images', [ImageController::class, 'storeForBottle'])->name('bottles.images.store');

    Route::delete('images/{image}', [ImageController::class, 'destroy'])->name('images.destroy');
    Route::resource('tags', TagController::class)->only(['index', 'store', 'destroy']);
});
