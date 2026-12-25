<?php

namespace Tests\Feature\Orders;

use App\Models\Order;
use App\Models\Setting;
use App\Services\Checkout\Cart;
use App\Services\Payments\FakePaymentGateway;
use App\Services\Payments\PaymentGateway;
use App\Services\Shipping\FakeShippingProvider;
use App\Services\Shipping\ShippingProvider;
use App\Support\Destination;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Symfony\Component\HttpFoundation\Response;
use Tests\Feature\Shop\StocksPerfumes;

trait PlacesOrders
{
    use StocksPerfumes;

    private const BANDUNG = ['id' => 1, 'label' => 'Coblong, Kota Bandung, Jawa Barat 40132', 'province' => 'JAWA BARAT'];

    private function openShop(): void
    {
        Setting::put('weights', ['20' => 10, '50' => 15, '100' => 25, 'box' => 100]);
        Setting::put('origin', ['id' => 2, 'label' => 'Menteng, Jakarta Pusat']);
        Setting::put('couriers', ['jne:REG', 'sicepat:REG']);
    }

    /** @param  list<array{int, int, int, int}>  $lines  parfum, ukuran, jumlah, harga yang terlihat */
    private function withCart(array $lines, ?string $voucher = null): static
    {
        return $this->withCredentials()->withCookie(Cart::COOKIE, (string) json_encode(['l' => $lines, 'p' => [], 'v' => $voucher]));
    }

    /**
     * @param  array<string, mixed>  $changes
     * @return array<string, mixed>
     */
    private function form(int $total, array $changes = []): array
    {
        return [
            'checkout_key' => (string) Str::uuid(),
            'name' => 'Pembeli Tes',
            'email' => 'Pembeli@Example.com',
            'phone' => '+62 812-3456-7890',
            'address' => 'Jalan Contoh No. 1, RT 01 RW 02',
            'destination' => Destination::seal(self::BANDUNG),
            'courier' => 'jne:REG',
            'total' => $total,
            ...$changes,
        ];
    }

    private function gateway(): FakePaymentGateway
    {
        $gateway = app(PaymentGateway::class);
        $this->assertInstanceOf(FakePaymentGateway::class, $gateway);

        return $gateway;
    }

    private function shippingProvider(): FakeShippingProvider
    {
        $provider = app(ShippingProvider::class);
        $this->assertInstanceOf(FakeShippingProvider::class, $provider);

        return $provider;
    }

    /** Pesanan satu decant 5 ml seharga 50.000 dari botol yang isinya bisa diatur. Ongkirnya 18.000. */
    private function placeOrder(int $remaining = 500, int $quantity = 1): Order
    {
        $this->openShop();
        $perfume = $this->perfume(prices: [50 => 50_000], remaining: $remaining);
        $this->withCart([[$perfume->id, 50, $quantity, 50_000]])
            ->post('/checkout', $this->form(50_000 * $quantity + 18_000))
            ->assertSessionHasNoErrors();

        return Order::query()->latest('id')->firstOrFail();
    }

    /** @return TestResponse<Response> */
    private function notifyPayment(Order $order, string $status = 'settlement', ?int $amount = null): TestResponse
    {
        return $this->postJson('/midtrans/notifikasi', $this->gateway()->notification($order, $status, 'qris', $amount));
    }
}
