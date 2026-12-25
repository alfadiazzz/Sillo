{!! $title !!}

{!! $text !!}
@if ($kind === App\Enums\OrderStatus::Shipped && $order->shipment)

Nomor resi: {!! $order->shipment->tracking_number !!}
@endif
@if ($button)

{!! $button !!}: {!! $url !!}
@endif

Nomor pesanan: {!! $order->number !!}
Total: {!! App\Support\Money::format($order->total) !!}
