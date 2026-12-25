import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { button, Notice, sectionTitle, textLink } from '@/components/shop/ui';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatRupiah } from '@/lib/format';

const METHODS = [
    ['qris', 'QRIS'],
    ['gopay', 'GoPay'],
    ['bank_transfer', 'Transfer bank'],
] as const;

/** Pengganti jendela Midtrans di komputer lokal. Tidak ada di server. */
export default function FakePaymentPage({
    number,
    total,
    action,
    back,
}: {
    number: string;
    total: number;
    action: string;
    back: string;
}) {
    const [busy, setBusy] = useState(false);
    const send = (method: string, status: string) =>
        router.post(
            action,
            { method, status },
            { onStart: () => setBusy(true), onFinish: () => setBusy(false) },
        );

    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-24 md:pt-10`}>
            <Head title="Pembayaran tiruan" />
            <div className="max-w-md">
                <Notice title="Ini pembayaran tiruan">
                    <p>
                        Tidak ada uang yang berpindah. Halaman ini hanya ada di
                        komputer lokal selama kunci Midtrans belum diisi.
                    </p>
                </Notice>
                <p className="mt-7 text-muted-foreground">{number}</p>
                <h1 className={sectionTitle}>{formatRupiah(total)}</h1>
                <div className="mt-5 space-y-2.5">
                    {METHODS.map(([method, label]) => (
                        <button
                            key={method}
                            type="button"
                            disabled={busy}
                            onClick={() => send(method, 'settlement')}
                            className={button('line', 'w-full')}
                        >
                            Bayar dengan {label}
                        </button>
                    ))}
                </div>
                <div className="mt-3 flex gap-6">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => send('bank_transfer', 'deny')}
                        className={textLink}
                    >
                        Coba pembayaran gagal
                    </button>
                    <Link href={back} className={textLink}>
                        Tutup
                    </Link>
                </div>
            </div>
        </div>
    );
}
