import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { AdminTitle } from '@/components/admin/ui';
import { button, textLink } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import { index, show } from '@/routes/admin/orders';

type Row = {
    number: string;
    name: string;
    status: string;
    label: string;
    total: number;
    created_at: string;
    decants: number;
};

const TABS = [
    ['dikerjakan', 'Perlu dikerjakan'],
    ['menunggu', 'Menunggu bayar'],
    ['dikirim', 'Dikirim'],
    ['selesai', 'Selesai'],
    ['batal', 'Batal dan kedaluwarsa'],
    ['semua', 'Semua'],
] as const;

const ACTIONS: Record<string, string> = {
    perlu_refund: 'Proses',
    dibayar: 'Lihat',
    dituang: 'Isi resi',
};

export default function OrderIndex({
    orders,
    tab,
    search,
    counts,
}: {
    orders: {
        data: Row[];
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    tab: string;
    search: string;
    counts: Record<string, number>;
}) {
    const [text, setText] = useState(search);

    return (
        <>
            <Head title="Pesanan" />
            <AdminTitle title="Pesanan" />
            <nav
                aria-label="Status pesanan"
                className="mb-6 flex gap-5 overflow-x-auto border-b whitespace-nowrap md:gap-7"
            >
                {TABS.map(([key, title]) => (
                    <Link
                        key={key}
                        href={index({ query: { status: key } })}
                        aria-current={key === tab ? 'page' : undefined}
                        className={cn(
                            'flex min-h-11 items-center border-b-2 border-transparent py-2.5',
                            key === tab && 'border-foreground font-medium',
                        )}
                    >
                        {title}
                        {key !== 'semua' && counts[key] > 0
                            ? ` ${counts[key]}`
                            : ''}
                    </Link>
                ))}
            </nav>
            <form
                role="search"
                className="relative mb-6 max-w-120"
                onSubmit={(event) => {
                    event.preventDefault();
                    router.get(index({ query: text ? { cari: text } : {} }));
                }}
            >
                <Search
                    aria-hidden="true"
                    className="absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2"
                />
                <Input
                    type="search"
                    aria-label="Cari nomor pesanan, nama, atau email"
                    placeholder="Cari nomor pesanan, nama, atau email"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    className="h-12 pl-11"
                />
            </form>
            {orders.data.length === 0 ? (
                <p className="rounded-md bg-muted p-6">
                    {search
                        ? `Tidak ada pesanan yang cocok dengan "${search}".`
                        : 'Belum ada pesanan di bagian ini.'}
                </p>
            ) : (
                <ul>
                    {orders.data.map((order) => (
                        <li
                            key={order.number}
                            className="relative grid grid-cols-[1fr_auto] gap-x-6 gap-y-0.5 border-t py-4 lg:grid-cols-[12rem_1fr_9rem_6rem_7.5rem_5rem] lg:items-center"
                        >
                            <div className="max-lg:order-2 max-lg:col-span-2">
                                <p className="font-medium">{order.number}</p>
                                <p className="text-[0.9375rem] text-muted-foreground">
                                    {formatDateTime(order.created_at)}
                                </p>
                            </div>
                            <p className="max-lg:order-3">{order.name}</p>
                            <p
                                className={cn(
                                    'font-medium max-lg:order-1',
                                    order.status === 'perlu_refund' &&
                                        'text-destructive',
                                )}
                            >
                                {order.label}
                            </p>
                            <p className="max-lg:order-3 max-lg:text-right">
                                {order.decants} decant
                            </p>
                            <p className="text-right max-lg:order-1">
                                {formatRupiah(order.total)}
                            </p>
                            <Link
                                href={show(order.number)}
                                aria-label={`${ACTIONS[order.status] ?? 'Lihat'} pesanan ${order.number}`}
                                className={cn(
                                    textLink,
                                    'max-lg:order-4 max-lg:justify-self-start lg:justify-self-end',
                                )}
                            >
                                {ACTIONS[order.status] ?? 'Lihat'}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
            {(orders.prev_page_url || orders.next_page_url) && (
                <div className="flex justify-between border-t pt-5">
                    {orders.prev_page_url ? (
                        <Link
                            href={orders.prev_page_url}
                            className={button('line')}
                        >
                            Sebelumnya
                        </Link>
                    ) : (
                        <span />
                    )}
                    {orders.next_page_url && (
                        <Link
                            href={orders.next_page_url}
                            className={button('line')}
                        >
                            Berikutnya
                        </Link>
                    )}
                </div>
            )}
        </>
    );
}

OrderIndex.layout = { breadcrumbs: [{ title: 'Pesanan', href: index() }] };
