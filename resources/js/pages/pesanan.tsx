import {
    Deferred,
    Head,
    Link,
    router,
    usePage,
    usePoll,
} from '@inertiajs/react';
import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import DecantRow from '@/components/shop/decant-row';
import {
    button,
    Columns,
    MoneySummary,
    pageTitle,
    sectionTitle,
    textLink,
} from '@/components/shop/ui';
import type { Money } from '@/components/shop/ui';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import {
    formatClock,
    formatDateTime,
    formatDay,
    formatRupiah,
} from '@/lib/format';
import { postJson, RequestFailed } from '@/lib/http';
import { register } from '@/routes';
import { cancel, check, complete, pay, reorder } from '@/routes/orders';
import { create as review } from '@/routes/orders/reviews';

type Status =
    | 'menunggu_bayar'
    | 'dibayar'
    | 'dituang'
    | 'dikirim'
    | 'selesai'
    | 'kedaluwarsa'
    | 'dibatalkan'
    | 'perlu_refund'
    | 'direfund';

type Order = {
    number: string;
    status: Status;
    statusLabel: string;
    createdAt: string;
    expiresAt: string | null;
    paidAt: string | null;
    completesAt: string | null;
    items: {
        id: number;
        name: string;
        brand: string;
        color: string | null;
        size: number;
        quantity: number;
        total: number;
    }[];
    money: Money;
    recipient: {
        name: string;
        phone: string;
        address: string | null;
        destination: string;
    };
    shipment: { courier: string; number: string } | null;
    refundedAt: string | null;
    reviewable: { slug: string; name: string }[];
    steps: Partial<Record<Status, string>>;
};

type Contact = { email: string | null; whatsapp: string | null };

type Snap = {
    pay: (
        token: string,
        callbacks: Record<
            'onSuccess' | 'onPending' | 'onError' | 'onClose',
            () => void
        >,
    ) => void;
};

const STEPS: [Status, string][] = [
    ['menunggu_bayar', 'Pesanan dibuat'],
    ['dibayar', 'Dibayar'],
    ['dituang', 'Dituang'],
    ['dikirim', 'Dikirim'],
    ['selesai', 'Selesai'],
];

const METHODS = [
    ['QRIS', 'Pindai dari aplikasi bank atau dompet digital'],
    ['GoPay', 'Bayar lewat aplikasi Gojek atau GoPay'],
    ['Transfer bank', 'Lewat nomor virtual account'],
];

const narrow = 'mt-8 max-w-140 md:mt-12';

/** Memuat jendela Midtrans sekali saja. */
function loadSnap({ url, key }: { url: string; key: string }): Promise<Snap> {
    const loaded = (window as { snap?: Snap }).snap;

    if (loaded) {
        return Promise.resolve(loaded);
    }

    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = url;
        script.dataset.clientKey = key;
        script.onload = () => {
            const { snap } = window as { snap?: Snap };

            if (snap) {
                resolve(snap);
            } else {
                reject(new Error('snap'));
            }
        };
        script.onerror = () => {
            script.remove();
            reject(new Error('snap'));
        };
        document.head.append(script);
    });
}

function contactHref({ email, whatsapp }: Contact, number: string) {
    const text = encodeURIComponent(`Pesanan ${number}`);

    if (whatsapp) {
        return `https://wa.me/${whatsapp.replace(/\D/g, '').replace(/^0/, '62')}?text=${text}`;
    }

    return email ? `mailto:${email}?subject=${text}` : null;
}

function Steps({ order }: { order: Order }) {
    const current = STEPS.findIndex(([status]) => status === order.status);

    return (
        <ol className={`${narrow} border-b border-border`}>
            {STEPS.map(([status, label], index) => {
                const done = index <= current;
                const at = order.steps[status];
                const next = [
                    index === current + 1 && status !== 'selesai'
                        ? 'Berikutnya'
                        : '',
                    status === 'selesai' && order.completesAt
                        ? `Otomatis ${formatDay(order.completesAt)}`
                        : '',
                ].find(Boolean);

                return (
                    <li
                        key={status}
                        aria-current={index === current ? 'step' : undefined}
                        className="flex items-center gap-3.5 border-t border-border py-3.5"
                    >
                        <span
                            aria-hidden="true"
                            className={`flex size-5.5 shrink-0 items-center justify-center rounded-full border ${done ? 'border-foreground bg-foreground text-background' : 'border-input'}`}
                        >
                            {done && <Check className="size-3.5" />}
                        </span>
                        <span
                            className={`flex-1 ${done ? 'font-medium' : 'text-muted-foreground'}`}
                        >
                            {label}
                            <span className="sr-only">
                                {done ? ', sudah' : ', belum'}
                            </span>
                        </span>
                        <span className="text-right text-[0.9375rem] text-muted-foreground md:text-base">
                            {done && at ? formatDateTime(at) : next}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

function Tracking({
    steps,
}: {
    steps?: { text: string; at: string }[] | null;
}) {
    if (!steps?.length) {
        return (
            <p className="mt-3 text-muted-foreground">
                Posisi paketnya belum bisa dibaca. Cek nomor resinya di situs
                kurir, atau buka lagi halaman ini nanti.
            </p>
        );
    }

    return (
        <ul className="mt-3.5 max-w-140">
            {steps.map(({ text, at }) => (
                <li
                    key={at + text}
                    className="border-t border-border py-3 md:flex md:justify-between md:gap-6"
                >
                    <p>{text}</p>
                    <p className="whitespace-nowrap text-muted-foreground">
                        {at}
                    </p>
                </li>
            ))}
        </ul>
    );
}

function Shipment({ shipment }: { shipment: NonNullable<Order['shipment']> }) {
    const [copied, setCopied] = useState(false);

    return (
        <div className="mt-7">
            <p className="text-muted-foreground">Nomor resi</p>
            <p className="flex flex-wrap items-baseline gap-x-4">
                <span className="font-display text-xl font-light break-all md:text-2xl">
                    {shipment.number}
                </span>
                <button
                    type="button"
                    onClick={() =>
                        navigator.clipboard
                            .writeText(shipment.number)
                            .then(() => setCopied(true))
                    }
                    className={textLink}
                >
                    <span aria-live="polite">
                        {copied ? 'Tersalin' : 'Salin'}
                    </span>
                </button>
            </p>
        </div>
    );
}

export default function OrderPage({
    order,
    contact,
    tracking,
}: {
    order: Order;
    contact: Contact;
    tracking?: { text: string; at: string }[] | null;
}) {
    const { props, url } = usePage();
    // Midtrans menambahkan parameter ini saat mengembalikan pembeli dari aplikasi lain.
    const [checking, setChecking] = useState(
        url.includes('transaction_status='),
    );
    const [late, setLate] = useState(false);
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const waiting = order.status === 'menunggu_bayar';
    const { start, stop } = usePoll(
        5000,
        { only: ['order'] },
        { autoStart: false },
    );
    const expiresAt = order.expiresAt;

    useEffect(() => {
        if (waiting) {
            start();
        }

        return stop;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [waiting]);

    useEffect(() => {
        if (!waiting || !expiresAt) {
            return;
        }

        const timer = setTimeout(
            () => setLate(true),
            Math.max(0, new Date(expiresAt).getTime() - Date.now()),
        );

        return () => clearTimeout(timer);
    }, [waiting, expiresAt]);

    const options = {
        preserveScroll: true,
        onStart: () => setBusy(true),
        onFinish: () => setBusy(false),
    };

    const openPayment = async () => {
        setBusy(true);
        setProblem(null);

        try {
            const payment = await postJson<{
                token: string;
                url: string;
                script: { url: string; key: string } | null;
            }>(pay.url(order.number));

            if (!payment.script) {
                window.location.assign(payment.url);

                return;
            }

            const snap = await loadSnap(payment.script).catch(() => null);

            if (!snap) {
                window.location.assign(payment.url);

                return;
            }

            snap.pay(payment.token, {
                onSuccess: () => setChecking(true),
                onPending: () => setChecking(true),
                onError: () =>
                    setProblem('Pembayarannya gagal. Coba cara bayar lain.'),
                onClose: () => undefined,
            });
        } catch (error) {
            setProblem(
                error instanceof RequestFailed
                    ? error.message
                    : 'Pembayaran belum bisa dibuka. Coba lagi.',
            );
        }

        setBusy(false);
    };

    const href = contactHref(contact, order.number);
    const ask = (label: string) =>
        href && (
            <a href={href} className={textLink}>
                {label}
            </a>
        );
    const again = (
        <button
            type="button"
            disabled={busy}
            onClick={() => router.post(reorder(order.number), {}, options)}
            className={button()}
        >
            Pesan lagi
        </button>
    );
    const total = formatRupiah(order.money.total);
    const address = (
        <div className="mt-7">
            <p className="font-medium">Dikirim ke</p>
            <p>
                {order.recipient.name}, {order.recipient.phone}
            </p>
            {order.recipient.address && <p>{order.recipient.address}</p>}
            <p>{order.recipient.destination}</p>
        </div>
    );

    const view = (): {
        title: string;
        text: ReactNode;
        actions?: ReactNode;
        more?: ReactNode;
    } => {
        switch (order.status) {
            case 'menunggu_bayar':
                if (checking || late) {
                    return {
                        title: 'Pembayaranmu sedang dicek',
                        text: 'Biasanya kurang dari satu menit. Halaman ini berubah sendiri setelah Midtrans mengabari kami, dan kamu juga menerima email.',
                        actions: (
                            <>
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                        router.post(
                                            check(order.number),
                                            {},
                                            options,
                                        )
                                    }
                                    className={button('line')}
                                >
                                    Cek lagi
                                </button>
                                {!late && (
                                    <button
                                        type="button"
                                        onClick={() => setChecking(false)}
                                        className={textLink}
                                    >
                                        Aku belum membayar
                                    </button>
                                )}
                            </>
                        ),
                    };
                }

                return {
                    title: `Bayar sebelum pukul ${formatClock(order.expiresAt ?? order.createdAt)}`,
                    text: (
                        <>
                            Totalnya{' '}
                            <strong className="font-medium">{total}</strong>.
                            Stok decantmu kami tahan sampai jam itu,{' '}
                            {formatDay(order.expiresAt ?? order.createdAt)} WIB.
                        </>
                    ),
                    actions: (
                        <>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => void openPayment()}
                                className={button()}
                            >
                                Bayar sekarang
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            'Batalkan pesanan ini? Stoknya dilepas untuk pembeli lain.',
                                        )
                                    ) {
                                        router.post(
                                            cancel(order.number),
                                            {},
                                            options,
                                        );
                                    }
                                }}
                                className={textLink}
                            >
                                Batalkan pesanan
                            </button>
                        </>
                    ),
                    more: (
                        <div className={narrow}>
                            <dl>
                                {METHODS.map(([name, text]) => (
                                    <div
                                        key={name}
                                        className="border-t border-border py-3.5 md:grid md:grid-cols-[10rem_1fr]"
                                    >
                                        <dt className="font-medium">{name}</dt>
                                        <dd className="text-muted-foreground">
                                            {text}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <p className="border-t border-border pt-3.5 text-[0.9375rem] text-muted-foreground">
                                Cara bayar dipilih di jendela Midtrans setelah
                                kamu menekan "Bayar sekarang".
                            </p>
                        </div>
                    ),
                };
            case 'dibayar':
                return {
                    title: 'Pembayaranmu sudah masuk',
                    text: 'Kami tuang decantmu dulu, lalu kirim. Nomor resinya datang lewat email.',
                    actions: !props.auth.user && (
                        <Link href={register()} className={button('line')}>
                            Buat akun dari pesanan ini
                        </Link>
                    ),
                    more: (
                        <>
                            <Steps order={order} />
                            {address}
                        </>
                    ),
                };
            case 'dituang':
                return {
                    title: 'Decantmu sudah dituang',
                    text: 'Tinggal dikemas dan diserahkan ke kurir. Nomor resinya datang lewat email.',
                    more: (
                        <>
                            <Steps order={order} />
                            {address}
                        </>
                    ),
                };
            case 'dikirim':
                return {
                    title: 'Decantmu sedang di jalan',
                    text: `Dikirim dengan ${order.shipment?.courier ?? order.money.courier}. Rekam video saat membuka paket, supaya bisa kami bantu kalau ada masalah.`,
                    actions: (
                        <>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                    router.post(
                                        complete(order.number),
                                        {},
                                        options,
                                    )
                                }
                                className={button()}
                            >
                                Sudah kuterima
                            </button>
                            {ask('Ada masalah')}
                        </>
                    ),
                    more: (
                        <>
                            {order.shipment && (
                                <Shipment shipment={order.shipment} />
                            )}
                            <Steps order={order} />
                            <h2 className="mt-7 text-[1.625rem]">
                                Posisi paket
                            </h2>
                            <Deferred
                                data="tracking"
                                fallback={
                                    <p
                                        role="status"
                                        className="mt-3 text-muted-foreground"
                                    >
                                        Memeriksa posisi paket…
                                    </p>
                                }
                            >
                                <Tracking steps={tracking} />
                            </Deferred>
                            {address}
                        </>
                    ),
                };
            case 'selesai':
                return {
                    title: 'Pesanan ini selesai',
                    text: 'Semoga ada yang jadi favoritmu. Kalau ada masalah dengan isinya, kabari kami paling lambat 7 hari setelah paket diterima.',
                    actions: (
                        <>
                            {again}
                            {ask('Ada masalah')}
                        </>
                    ),
                    more: (
                        <>
                            {order.reviewable.length > 0 && (
                                <div className={narrow}>
                                    <h2 className={sectionTitle}>
                                        Bagaimana wanginya?
                                    </h2>
                                    <ul className="mt-3 border-b">
                                        {order.reviewable.map((perfume) => (
                                            <li
                                                key={perfume.slug}
                                                className="flex items-center justify-between gap-4 border-t py-1.5"
                                            >
                                                {perfume.name}
                                                <Link
                                                    href={review({
                                                        order: order.number,
                                                        perfume: perfume.slug,
                                                    })}
                                                    aria-label={`Tulis ulasan ${perfume.name}`}
                                                    className={textLink}
                                                >
                                                    Tulis ulasan
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {order.shipment && (
                                <Shipment shipment={order.shipment} />
                            )}
                            <Steps order={order} />
                            {address}
                        </>
                    ),
                };
            case 'kedaluwarsa':
                return {
                    title: 'Waktu bayarnya sudah habis',
                    text: `Pesanan ini ditutup${order.expiresAt ? ` pukul ${formatClock(order.expiresAt)}` : ''} dan stoknya dilepas. Kalau kamu telanjur membayar, uangnya tetap tercatat dan kami kabari lewat email.`,
                    actions: (
                        <>
                            {again}
                            {ask('Tanya kami')}
                        </>
                    ),
                };
            case 'dibatalkan':
                return {
                    title: 'Pesanan ini dibatalkan',
                    text: 'Stoknya sudah dilepas dan tidak ada yang perlu dibayar.',
                    actions: again,
                };
            default:
                return {
                    title:
                        order.status === 'direfund'
                            ? 'Uangmu sudah dikembalikan'
                            : 'Uangmu akan kami kembalikan',
                    text:
                        order.status === 'direfund'
                            ? 'Kami kembalikan lewat Midtrans. Lama masuknya bergantung pada bank atau dompet digitalmu.'
                            : `Pembayaran ${total} sudah kami terima, tetapi pesanan ini tidak bisa dilanjutkan. Kami proses manual lewat Midtrans, lalu mengabarimu lewat email.`,
                    actions: ask('Hubungi kami'),
                    more: (
                        <dl className={narrow}>
                            {[
                                [
                                    'Pembayaran masuk',
                                    order.paidAt &&
                                        formatDateTime(order.paidAt),
                                ],
                                [
                                    'Pengembalian',
                                    order.refundedAt
                                        ? formatDateTime(order.refundedAt)
                                        : 'Sedang diproses',
                                ],
                            ].map(([label, value]) => (
                                <div
                                    key={label}
                                    className="flex justify-between gap-5 border-t border-border py-3.5"
                                >
                                    <dt className="font-medium">{label}</dt>
                                    <dd className="text-right text-muted-foreground">
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    ),
                };
        }
    };

    const { title, text, actions, more } = view();

    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-16 md:pt-10 md:pb-28`}>
            <Head title={`Pesanan ${order.number}`}>
                <meta name="robots" content="noindex" />
            </Head>
            <Columns
                className="md:mt-8"
                aside={
                    <>
                        <p className="text-muted-foreground">Nomor pesanan</p>
                        <p className="font-display text-[1.625rem] font-light">
                            {order.number}
                        </p>
                        <ul className="mt-3.5 space-y-3.5">
                            {order.items.map((item) => (
                                <DecantRow key={item.id} {...item} />
                            ))}
                        </ul>
                        <div className="my-5 border-t border-border" />
                        <MoneySummary money={order.money} />
                    </>
                }
            >
                <div aria-live="polite">
                    <h1 className={pageTitle}>{title}</h1>
                    <p className="mt-4.5 max-w-140 text-[1.0625rem] md:text-xl">
                        {text}
                    </p>
                </div>
                {problem && (
                    <p role="alert" className="mt-4 text-destructive">
                        {problem}
                    </p>
                )}
                {actions && (
                    <div className="mt-7 flex flex-wrap items-center gap-6">
                        {actions}
                    </div>
                )}
                {more}
            </Columns>
        </div>
    );
}
