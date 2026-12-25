<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\Money;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Kabar untuk admin bahwa ada uang pembeli yang harus dikembalikan. */
class RefundNeededMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public Order $order) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Uang pesanan {$this->order->number} perlu dikembalikan");
    }

    public function content(): Content
    {
        return new Content(htmlString: view('emails.refund-needed', [
            'number' => $this->order->number,
            'total' => Money::format($this->order->total),
            'reason' => $this->order->statusChanges()->latest('id')->value('note'),
            'url' => route('admin.orders.show', $this->order),
        ])->render());
    }
}
