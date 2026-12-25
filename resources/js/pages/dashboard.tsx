import { Head, Link, router } from '@inertiajs/react';
import { BottleTile } from '@/components/shop/bottle';
import { button, pageTitle, textLink } from '@/components/shop/ui';
import { formatDate, formatRupiah } from '@/lib/format';
import { catalog } from '@/routes';
import { reorder, show } from '@/routes/orders';
import { create as review } from '@/routes/orders/reviews';

type Order = {
    number: string;
    status: string;
    statusLabel: string;
    total: number;
    created_at: string;
    perfumes: {
        id: number;
        name: string;
        brand: string;
        color: string | null;
    }[];
    review: string | null;
};

const ACTIONS: Record<string, string> = {
    menunggu_bayar: 'Bayar',
    dikirim: 'Lacak',
};

function Action({ order }: { order: Order }) {
    if (['kedaluwarsa', 'dibatalkan'].includes(order.status)) {
        return (
            <button
                type="button"
                aria-label={`Pesan lagi ${order.number}`}
                onClick={() => router.post(reorder(order.number))}
                className={textLink}
            >
                Pesan lagi
            </button>
        );
    }

    return order.review ? (
        <Link
            href={review({ order: order.number, perfume: order.review })}
            aria-label={`Tulis ulasan untuk ${order.number}`}
            className={textLink}
        >
            Tulis ulasan
        </Link>
    ) : (
        <Link
            href={show(order.number)}
            aria-label={`${ACTIONS[order.status] ?? 'Lihat'} ${order.number}`}
            className={textLink}
        >
            {ACTIONS[order.status] ?? 'Lihat'}
        </Link>
    );
}

export default function Orders({
    orders,
}: {
    orders: {
        data: Order[];
        prev_page_url: string | null;
        next_page_url: string | null;
    };
}) {
    if (orders.data.length === 0) {
        return (
            <>
                <Head title="Pesanan" />
                <h1 className={pageTitle}>Belum ada pesanan</h1>
                <p className="mt-3.5 max-w-120">
                    Pesanan yang kamu buat dengan email ini akan muncul di sini,
                    termasuk yang dibuat sebelum punya akun.
                </p>
                <Link
                    href={catalog()}
                    className={button('dark', 'mt-6 inline-flex')}
                >
                    Lihat koleksi
                </Link>
            </>
        );
    }

    return (
        <>
            <Head title="Pesanan" />
            <h1 className={pageTitle}>Pesanan</h1>
            <ul className="mt-5 border-b md:mt-9">
                {orders.data.map((order) => (
                    <li
                        key={order.number}
                        className="border-t py-4.5 md:grid md:grid-cols-[12rem_minmax(0,1fr)_7rem_7.5rem] md:items-center md:gap-6 md:py-6"
                    >
                        <div className="flex gap-2">
                            {order.perfumes
                                .slice(0, 3)
                                .map(({ id, ...perfume }) => (
                                    <BottleTile
                                        key={id}
                                        {...perfume}
                                        empty={false}
                                        className="w-14"
                                    />
                                ))}
                        </div>
                        <div className="mt-3 md:mt-0">
                            <p className="font-medium">{order.statusLabel}</p>
                            <p className="text-muted-foreground">
                                <Link
                                    href={show(order.number)}
                                    className="inline-block py-0.5 underline-offset-4 hover:underline"
                                >
                                    {order.number}
                                </Link>
                                , {formatDate(order.created_at)}
                            </p>
                        </div>
                        <div className="mt-1 flex items-center justify-between md:contents">
                            <p>{formatRupiah(order.total)}</p>
                            <div className="text-right">
                                <Action order={order} />
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
            <div className="mt-3 flex gap-6">
                {orders.prev_page_url && (
                    <Link href={orders.prev_page_url} className={textLink}>
                        Lebih baru
                    </Link>
                )}
                {orders.next_page_url && (
                    <Link href={orders.next_page_url} className={textLink}>
                        Lebih lama
                    </Link>
                )}
            </div>
        </>
    );
}
