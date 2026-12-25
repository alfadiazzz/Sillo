@php
    use App\Support\Money;
    $row = 'padding:4px 0;font-size:16px';
@endphp
<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>{{ $title }}</title>
</head>
<body style="margin:0;padding:0;background:#f4efe6;color:#14201c;font-family:'Hanken Grotesk',Helvetica,Arial,sans-serif;line-height:1.5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;text-align:left">
    <tr><td style="padding:32px 24px">
        <p style="margin:0;font-family:Jost,Helvetica,Arial,sans-serif;font-size:28px;font-weight:300;letter-spacing:1px">sillo</p>
        <h1 style="margin:28px 0 0;font-family:Jost,Helvetica,Arial,sans-serif;font-size:36px;font-weight:300;line-height:1.1">{{ $title }}</h1>
        <p style="margin:14px 0 0;font-size:17px">{{ $text }}</p>
        @if ($kind === App\Enums\OrderStatus::Shipped && $order->shipment)
            <p style="margin:18px 0 0;color:#46504b">Nomor resi</p>
            <p style="margin:0;font-size:22px">{{ $order->shipment->tracking_number }}</p>
        @endif
        @if ($button)
            <p style="margin:24px 0 0"><a href="{{ $url }}" style="display:inline-block;padding:13px 22px;border-radius:5px;background:#14201c;color:#f4efe6;font-weight:600;text-decoration:none">{{ $button }}</a></p>
        @endif
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:32px;border-top:1px solid #c3c1b9">
            <tr><td colspan="2" style="padding:20px 0 12px"><span style="color:#46504b">Nomor pesanan</span><br><span style="font-size:22px">{{ $order->number }}</span></td></tr>
            @foreach ($items as $item)
                <tr>
                    <td style="{{ $row }}">{{ $item->perfume_name }}<br><span style="color:#46504b;font-size:15px">{{ intdiv($item->size, 10) }} ml, {{ $item->quantity }} decant</span></td>
                    <td align="right" valign="top" style="{{ $row }};white-space:nowrap">{{ Money::format($item->unit_price * $item->quantity) }}</td>
                </tr>
            @endforeach
            <tr><td colspan="2" style="padding-top:12px;border-bottom:1px solid #c3c1b9"></td></tr>
            @if ($order->pack_discount)
                <tr><td style="{{ $row }}">Diskon paket coba</td><td align="right" style="{{ $row }}">-{{ Money::format($order->pack_discount) }}</td></tr>
            @endif
            @if ($order->voucher_discount)
                <tr><td style="{{ $row }}">Voucher {{ $order->voucher_code }}</td><td align="right" style="{{ $row }}">-{{ Money::format($order->voucher_discount) }}</td></tr>
            @endif
            <tr><td style="{{ $row }}">Ongkir, {{ $order->courier_name }}</td><td align="right" style="{{ $row }}">{{ Money::format($order->shipping_cost) }}</td></tr>
            <tr><td style="{{ $row }};font-weight:600">Total</td><td align="right" style="{{ $row }};font-weight:600">{{ Money::format($order->total) }}</td></tr>
        </table>
    </td></tr>
    <tr><td style="padding:24px;background:#14201c;color:#c9c6b9;font-size:14px">Kamu menerima email ini karena memesan di Sillo. Balas email ini kalau ada yang ingin ditanyakan.</td></tr>
</table>
</td></tr></table>
</body>
</html>
