<?php

use App\Http\Controllers\Admin\BottleController;
use App\Http\Controllers\Admin\BundleController;
use App\Http\Controllers\Admin\ImageController;
use App\Http\Controllers\Admin\LabelController;
use App\Http\Controllers\Admin\OrderController;
use App\Http\Controllers\Admin\PerfumeController;
use App\Http\Controllers\Admin\PourController;
use App\Http\Controllers\Admin\ReportController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\TagController;
use App\Http\Controllers\Admin\TodayController;
use App\Http\Controllers\Admin\VoucherController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', TodayController::class)->name('index');

    Route::controller(OrderController::class)->prefix('pesanan')->name('orders.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::get('{order}', 'show')->name('show');
        Route::post('{order}/kirim', 'ship')->name('ship');
        Route::post('{order}/perlu-refund', 'needsRefund')->name('needs-refund');
        Route::post('{order}/refund', 'refund')->name('refund');
        Route::put('{order}/catatan', 'note')->name('note');
    });

    Route::get('daftar-tuang', [PourController::class, 'index'])->name('pours.index');
    Route::post('daftar-tuang/{allocation}', [PourController::class, 'store'])->name('pours.store');
    Route::get('label', LabelController::class)->name('labels');

    Route::put('paket-coba/diskon', [BundleController::class, 'discount'])->name('bundles.discount');
    Route::resource('paket-coba', BundleController::class)->only(['index', 'store', 'update', 'destroy'])
        ->parameters(['paket-coba' => 'bundle'])->names('bundles');
    Route::resource('voucher', VoucherController::class)->only(['index', 'store', 'update'])->names('vouchers');

    Route::get('ulasan', [ReviewController::class, 'index'])->name('reviews.index');
    Route::put('ulasan/{review}', [ReviewController::class, 'update'])->name('reviews.update');

    Route::get('laporan', [ReportController::class, 'index'])->name('reports.index');
    Route::get('laporan/csv', [ReportController::class, 'csv'])->name('reports.csv');
    Route::get('pengaturan', [SettingController::class, 'edit'])->name('settings.edit');
    Route::put('pengaturan', [SettingController::class, 'update'])->name('settings.update');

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
