import { Head, Link } from '@inertiajs/react';
import { adminHeading, AdminTitle } from '@/components/admin/ui';
import { button, inlineLink, Notice, textLink } from '@/components/shop/ui';
import VolumeGauge from '@/components/volume-gauge';
import {
    formatDateTime,
    formatDay,
    formatMl,
    formatRupiah,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import { index } from '@/routes/admin';
import { show as showBottle } from '@/routes/admin/bottles';
import { index as orders, show } from '@/routes/admin/orders';
import { index as pours } from '@/routes/admin/pours';
import { index as reviewIndex } from '@/routes/admin/reviews';
import { edit as settings } from '@/routes/admin/settings';

type Props = {
    refunds: { number: string; total: number; reason: string | null }[];
    problems: { number: string | null; problem: string }[];
    pour: { decants: number; orders: number; since: string | null };
    ship: number;
    reviews: number;
    low: {
        id: number;
        name: string;
        initial_volume: number;
        remaining: number;
        decants: number;
    }[];
    hasExampleValues: boolean;
};

export default function Today({
    refunds,
    problems,
    pour,
    ship,
    reviews,
    low,
    hasExampleValues,
}: Props) {
    const tasks = [
        ...refunds.map((order) => ({
            key: `refund-${order.number}`,
            title: 'Uang pembeli perlu dikembalikan',
            text: `${order.number}, ${formatRupiah(order.total)}. ${order.reason ?? ''}`,
            action: 'Proses',
            href: show(order.number),
            urgent: true,
        })),
        ...problems.map((problem, i) => ({
            key: `masalah-${i}`,
            title: 'Pembayaran perlu diperiksa',
            text: `${problem.number}. ${problem.problem}`,
            action: 'Buka pesanan',
            href: show(problem.number ?? ''),
            urgent: true,
        })),
        pour.decants > 0 && {
            key: 'tuang',
            title: `${pour.decants} decant perlu dituang`,
            text: `Dari ${pour.orders} pesanan yang sudah dibayar.${pour.since ? ` Yang paling lama menunggu sejak ${formatDateTime(pour.since)}.` : ''}`,
            action: 'Buka daftar tuang',
            href: pours(),
            urgent: false,
        },
        ship > 0 && {
            key: 'kirim',
            title: `${ship} paket perlu dikirim`,
            text: 'Sudah dituang, belum ada nomor resinya.',
            action: 'Isi resi',
            href: orders(),
            urgent: false,
        },
        reviews > 0 && {
            key: 'ulasan',
            title: `${reviews} ulasan menunggu`,
            text: 'Tampil di toko setelah kamu periksa.',
            action: 'Periksa',
            href: reviewIndex(),
            urgent: false,
        },
    ].filter((task) => task !== false);

    return (
        <>
            <Head title="Hari ini" />
            <AdminTitle
                title="Hari ini"
                sub={formatDay(new Date().toISOString())}
            />
            {hasExampleValues && (
                <Notice
                    title="Pengaturan toko masih berisi contoh"
                    className="mb-8"
                >
                    Berat paket, kota asal, dan kurir belum kamu pastikan.{' '}
                    <Link href={settings()} className={inlineLink}>
                        Buka pengaturan
                    </Link>
                </Notice>
            )}
            {tasks.length === 0 ? (
                <div className="rounded-md bg-muted p-6 md:p-8">
                    <h2 className={adminHeading}>Tidak ada yang menunggu</h2>
                    <p className="mt-2">
                        Pesanan yang sudah dibayar akan muncul di sini.
                    </p>
                </div>
            ) : (
                <ul>
                    {tasks.map((task) => (
                        <li
                            key={task.key}
                            className="flex flex-col gap-3 border-t py-4 md:flex-row md:items-center md:justify-between md:gap-6"
                        >
                            <div>
                                <h2
                                    className={cn(
                                        'text-2xl leading-tight md:text-3xl',
                                        task.urgent && 'text-destructive',
                                    )}
                                >
                                    {task.title}
                                </h2>
                                <p className="mt-1 text-muted-foreground">
                                    {task.text}
                                </p>
                            </div>
                            <Link
                                href={task.href}
                                className={button(
                                    task.urgent ? 'dark' : 'line',
                                    'shrink-0 self-start md:self-auto',
                                )}
                            >
                                {task.action}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
            {low.length > 0 && (
                <section className="mt-10 md:mt-14">
                    <h2 className={adminHeading}>Botol yang hampir habis</h2>
                    <ul className="mt-5 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
                        {low.map((bottle) => (
                            <li
                                key={bottle.id}
                                className="flex items-center gap-5"
                            >
                                <VolumeGauge
                                    remaining={bottle.remaining}
                                    initial={bottle.initial_volume}
                                    className="h-28 shrink-0"
                                    captionClassName="sr-only"
                                />
                                <div>
                                    <p className="font-medium">{bottle.name}</p>
                                    <p>
                                        Sisa {formatMl(bottle.remaining)} dari{' '}
                                        {formatMl(bottle.initial_volume)}
                                    </p>
                                    <p className="text-muted-foreground">
                                        Cukup {bottle.decants} decant 5 ml
                                    </p>
                                    <Link
                                        href={showBottle(bottle.id)}
                                        className={textLink}
                                    >
                                        Buka botol
                                    </Link>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}

Today.layout = { breadcrumbs: [{ title: 'Hari ini', href: index() }] };
