<?php

namespace App\Mail;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Setting;
use App\Support\Money;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\URL;

/**
 * Email untuk pembeli. `kind` adalah status yang dikabarkan, bukan status pesanan saat email terkirim.
 */
class OrderMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public Order $order, public OrderStatus $kind) {}

    public function envelope(): Envelope
    {
        /** @var string|null $contact */
        $contact = Setting::read('contact')['email'] ?? null;

        return new Envelope(
            replyTo: $contact === null ? [] : [new Address($contact)],
            subject: $this->copy()['title'].", pesanan {$this->order->number}",
        );
    }

    public function content(): Content
    {
        return new Content(view: 'emails.order', text: 'emails.order-text', with: [
            ...$this->copy(),
            'items' => $this->order->items()->get(),
            'url' => URL::signedRoute('orders.open', $this->order),
        ]);
    }

    /** @return array{title: string, text: string, button: string|null} */
    private function copy(): array
    {
        $total = Money::format($this->order->total);

        return match ($this->kind) {
            OrderStatus::AwaitingPayment => [
                'title' => 'Bayar sebelum pukul '.$this->order->expires_at?->timezone('Asia/Jakarta')->format('H.i').' WIB',
                'text' => "Pesananmu sudah dibuat dan stoknya kami tahan. Totalnya {$total}.",
                'button' => 'Bayar sekarang',
            ],
            OrderStatus::Paid => [
                'title' => 'Pembayaranmu sudah masuk',
                'text' => 'Kami tuang decantmu dulu, lalu kirim. Nomor resinya menyusul lewat email.',
                'button' => 'Lihat pesanan',
            ],
            OrderStatus::Shipped => [
                'title' => 'Decantmu sedang di jalan',
                'text' => "Dikirim dengan {$this->order->shipment?->courier_name}. Rekam video saat membuka paket, supaya bisa kami bantu kalau ada masalah.",
                'button' => 'Lacak paket',
            ],
            default => [
                'title' => 'Uangmu sudah dikembalikan',
                'text' => Money::format($this->order->payment->refund_amount ?? $this->order->total).' kami kembalikan lewat Midtrans. Lama masuknya bergantung pada bank atau dompet digitalmu.',
                'button' => null,
            ],
        };
    }
}
