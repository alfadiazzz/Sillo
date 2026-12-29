<?php

namespace App\Providers;

use App\Services\Payments\FakePaymentGateway;
use App\Services\Payments\MidtransGateway;
use App\Services\Payments\PaymentGateway;
use App\Services\Shipping\FakeShippingProvider;
use App\Services\Shipping\RajaOngkirProvider;
use App\Services\Shipping\ShippingProvider;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\DevCommands;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use RuntimeException;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(PaymentGateway::class, fn () => filled(config('services.midtrans.server_key'))
            ? new MidtransGateway(
                config()->string('services.midtrans.server_key'),
                config()->string('services.midtrans.client_key'),
                filled(config('services.midtrans.signature_key'))
                    ? config()->string('services.midtrans.signature_key')
                    : throw new RuntimeException('MIDTRANS_SIGNATURE_KEY belum diisi di .env.'),
                config()->boolean('services.midtrans.production'),
            )
            : $this->fake(FakePaymentGateway::class, 'MIDTRANS_SERVER_KEY'));

        $this->app->singleton(ShippingProvider::class, fn () => filled(config('services.rajaongkir.key'))
            ? new RajaOngkirProvider(config()->string('services.rajaongkir.key'))
            : $this->fake(FakeShippingProvider::class, 'RAJAONGKIR_API_KEY'));
    }

    /**
     * Versi tiruan hanya untuk komputer lokal dan tes. Di server, kunci yang kosong harus terlihat sebagai kesalahan.
     *
     * @template T of object
     *
     * @param  class-string<T>  $class
     * @return T
     */
    private function fake(string $class, string $missing): object
    {
        if (! $this->app->environment('local', 'testing')) {
            throw new RuntimeException("{$missing} belum diisi di .env.");
        }

        return new $class;
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        // Di Vercel semua permintaan datang lewat perantaranya.
        if (config()->boolean('app.showcase')) {
            TrustProxies::at('*');
        }

        // Pesanan kedaluwarsa ditutup oleh penjadwal, jadi `composer dev` ikut menjalankannya.
        DevCommands::artisan('schedule:work', 'jadwal');
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
