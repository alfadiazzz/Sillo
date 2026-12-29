<?php

use App\Http\Controllers\HomeController;
use App\Http\Controllers\Shop\AccountController;
use App\Http\Controllers\Shop\AddressController;
use App\Http\Controllers\Shop\CartController;
use App\Http\Controllers\Shop\CatalogController;
use App\Http\Controllers\Shop\CheckoutController;
use App\Http\Controllers\Shop\FakePaymentController;
use App\Http\Controllers\Shop\OrderController;
use App\Http\Controllers\Shop\PackController;
use App\Http\Controllers\Shop\PaymentNotificationController;
use App\Http\Controllers\Shop\PerfumeController;
use App\Http\Controllers\Shop\PolicyController;
use App\Http\Controllers\Shop\QuizController;
use App\Http\Controllers\Shop\ReviewController;
use App\Http\Controllers\Shop\SitemapController;
use App\Http\Controllers\Shop\WaitlistController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');
Route::get('koleksi', CatalogController::class)->name('catalog');
Route::get('parfum/{perfume:slug}', PerfumeController::class)->name('perfume');

foreach (['shipping' => 'pengiriman', 'returns' => 'pengembalian', 'privacy' => 'privasi'] as $name => $page) {
    Route::get($page, PolicyController::class)->defaults('page', $page)->name("policy.{$name}");
}

Route::get('kabari', [WaitlistController::class, 'show'])->name('waitlist.show');
Route::post('kabari', [WaitlistController::class, 'store'])->name('waitlist.store');

Route::get('sitemap.xml', [SitemapController::class, 'sitemap'])->name('sitemap');
Route::get('robots.txt', [SitemapController::class, 'robots'])->name('robots');

Route::get('kuis', [QuizController::class, 'show'])->name('quiz.show');
Route::get('kuis/hasil', [QuizController::class, 'result'])->name('quiz.result');
Route::get('paket-coba', [PackController::class, 'show'])->name('pack.show');
Route::post('paket-coba', [PackController::class, 'store'])->name('pack.store');

Route::controller(CartController::class)->prefix('keranjang')->name('cart.')->group(function () {
    Route::get('/', 'show')->name('show');
    Route::post('/', 'store')->name('store');
    Route::post('coba', 'storeSamples')->name('samples');
    Route::post('voucher', 'applyVoucher')->middleware('throttle:20,1')->name('voucher.store');
    Route::delete('voucher', 'removeVoucher')->name('voucher.destroy');
    Route::patch('{key}', 'update')->name('update');
    Route::delete('{key}', 'destroy')->name('destroy');
});

Route::controller(CheckoutController::class)->prefix('checkout')->name('checkout.')->group(function () {
    Route::get('/', 'show')->name('show');
    Route::post('/', 'store')->middleware('throttle:10,1')->name('store');
    Route::get('tujuan', 'destinations')->middleware('throttle:40,1')->name('destinations');
    Route::post('ongkir', 'rates')->middleware('throttle:30,1')->name('rates');
});

Route::get('lacak', [OrderController::class, 'lookup'])->name('track.show');
Route::post('lacak', [OrderController::class, 'track'])->middleware('throttle:10,1')->name('track.store');

Route::controller(OrderController::class)->prefix('pesanan/{order}')->name('orders.')->group(function () {
    Route::get('/', 'show')->name('show');
    Route::get('buka', 'open')->middleware('signed')->name('open');
    Route::post('bayar', 'pay')->middleware('throttle:20,1')->name('pay');
    Route::post('cek', 'check')->middleware('throttle:20,1')->name('check');
    Route::post('batal', 'cancel')->middleware('throttle:10,1')->name('cancel');
    Route::post('diterima', 'complete')->name('complete');
    Route::post('pesan-lagi', 'reorder')->name('reorder');
    Route::get('ulasan/{perfume:slug}', [ReviewController::class, 'create'])->name('reviews.create')->withoutScopedBindings();
    Route::post('ulasan/{perfume:slug}', [ReviewController::class, 'store'])->middleware('throttle:10,1')->name('reviews.store')->withoutScopedBindings();
});

Route::post('midtrans/notifikasi', PaymentNotificationController::class)->name('payment.notification');

if (app()->environment('local', 'testing') && blank(config('services.midtrans.server_key'))) {
    Route::get('bayar-tiruan/{order}', [FakePaymentController::class, 'show'])->name('fake-payment.show');
    Route::post('bayar-tiruan/{order}', [FakePaymentController::class, 'store'])->name('fake-payment.store');
}

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [AccountController::class, 'orders'])->name('dashboard');
    Route::get('akun/wishlist', [AccountController::class, 'wishlist'])->name('wishlist.index');
    Route::put('akun/wishlist/{perfume}', [AccountController::class, 'save'])->name('wishlist.store');
    Route::delete('akun/wishlist/{perfume}', [AccountController::class, 'unsave'])->name('wishlist.destroy');
    Route::resource('akun/alamat', AddressController::class)->only(['index', 'store', 'update', 'destroy'])
        ->parameters(['alamat' => 'address'])->names('addresses');
});

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';

// Supaya alamat yang salah tetap melewati middleware web, jadi navigasinya tahu siapa yang masuk.
Route::fallback(fn () => abort(404));
