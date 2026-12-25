import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { adminHeading, AdminTitle } from '@/components/admin/ui';
import { button, inlineLink } from '@/components/shop/ui';
import { Checkbox } from '@/components/ui/checkbox';
import VolumeGauge from '@/components/volume-gauge';
import { formatClock, formatMl } from '@/lib/format';
import { labels } from '@/routes/admin';
import { show as showBottle } from '@/routes/admin/bottles';
import { show } from '@/routes/admin/orders';
import { index, store } from '@/routes/admin/pours';

type BottleGroup = {
    id: number;
    name: string;
    batch_code: string | null;
    remaining: number;
    initial_volume: number;
    decants: {
        id: number;
        size: number;
        order: string;
        poured_at: string | null;
    }[];
};

export default function PourList({
    waiting,
    bottles,
}: {
    waiting: number;
    bottles: BottleGroup[];
}) {
    const [pouring, setPouring] = useState<number | null>(null);

    return (
        <>
            <Head title="Daftar tuang" />
            <AdminTitle
                title="Daftar tuang"
                sub={
                    waiting > 0 &&
                    `${waiting} decant lagi dari ${bottles.length} botol. Ambil botolnya satu per satu.`
                }
            >
                {waiting > 0 && (
                    <Link href={labels()} className={button('line')}>
                        Cetak label
                    </Link>
                )}
            </AdminTitle>
            {bottles.length === 0 ? (
                <div className="rounded-md bg-muted p-6 md:p-8">
                    <h2 className={adminHeading}>Semua sudah dituang</h2>
                    <p className="mt-2">
                        Decant dari pesanan yang sudah dibayar akan muncul di
                        sini.
                    </p>
                </div>
            ) : (
                <>
                    {bottles.map((bottle) => (
                        <section
                            key={bottle.id}
                            className="grid gap-x-16 gap-y-3.5 border-t py-6 md:py-8 lg:grid-cols-[21rem_1fr]"
                        >
                            <div className="flex items-center gap-5">
                                <VolumeGauge
                                    remaining={bottle.remaining}
                                    initial={bottle.initial_volume}
                                    className="h-24 shrink-0 md:h-32"
                                    captionClassName="sr-only"
                                />
                                <div>
                                    <h2 className="text-2xl leading-tight md:text-[1.75rem]">
                                        {bottle.name}
                                    </h2>
                                    <p>
                                        Botol{' '}
                                        <Link
                                            href={showBottle(bottle.id)}
                                            className={inlineLink}
                                        >
                                            {bottle.batch_code ??
                                                `nomor ${bottle.id}`}
                                        </Link>
                                    </p>
                                    <p className="text-muted-foreground">
                                        Sisa {formatMl(bottle.remaining)} dari{' '}
                                        {formatMl(bottle.initial_volume)}
                                    </p>
                                </div>
                            </div>
                            <ul className="divide-y">
                                {bottle.decants.map((decant) => (
                                    <li key={decant.id}>
                                        <label className="flex min-h-14 cursor-pointer items-center gap-4 py-2 has-disabled:cursor-default">
                                            <Checkbox
                                                className="size-6"
                                                checked={
                                                    decant.poured_at !== null ||
                                                    pouring === decant.id
                                                }
                                                disabled={
                                                    decant.poured_at !== null ||
                                                    pouring !== null
                                                }
                                                onCheckedChange={() =>
                                                    router.post(
                                                        store(decant.id),
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                            onStart: () =>
                                                                setPouring(
                                                                    decant.id,
                                                                ),
                                                            onFinish: () =>
                                                                setPouring(
                                                                    null,
                                                                ),
                                                        },
                                                    )
                                                }
                                            />
                                            <span className="w-18 font-display text-2xl font-light">
                                                {formatMl(decant.size)}
                                            </span>
                                            <span className="flex flex-1 flex-col sm:flex-row sm:justify-between sm:gap-4">
                                                <Link
                                                    href={show(decant.order)}
                                                    className="self-start hover:underline"
                                                >
                                                    {decant.order}
                                                </Link>
                                                <span className="text-muted-foreground">
                                                    {decant.poured_at
                                                        ? `Dituang ${formatClock(decant.poured_at)}`
                                                        : 'Belum dituang'}
                                                </span>
                                            </span>
                                        </label>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                    <p className="border-t pt-4.5">
                        Mencentang satu decant langsung mengurangi isi botolnya,
                        termasuk susut. Kalau salah centang, perbaiki lewat
                        koreksi di halaman botol.
                    </p>
                </>
            )}
        </>
    );
}

PourList.layout = { breadcrumbs: [{ title: 'Daftar tuang', href: index() }] };
