import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { AdminTitle } from '@/components/admin/ui';
import { BottleTile } from '@/components/shop/bottle';
import { button, textLink } from '@/components/shop/ui';
import { formatDate, formatMl } from '@/lib/format';
import { cn } from '@/lib/utils';
import { show } from '@/routes/admin/orders';
import { index, update } from '@/routes/admin/reviews';

type Review = {
    id: number;
    name: string;
    rating: number;
    body: string;
    reject_reason: string | null;
    created_at: string;
    sizes: number[];
    number: string;
    perfume: { name: string; brand: string; color: string | null };
};

const TABS = [
    ['menunggu', 'Menunggu', 'Tidak ada ulasan yang menunggu.'],
    ['tampil', 'Tampil', 'Belum ada ulasan yang tampil di toko.'],
    ['ditolak', 'Ditolak', 'Belum ada ulasan yang ditolak.'],
] as const;

const REASONS = { spam: 'Spam', kata_kasar: 'Kata kasar' };

function Row({ review, status }: { review: Review; status: string }) {
    const [rejecting, setRejecting] = useState(false);
    const [reason, setReason] = useState<string>('spam');
    const [busy, setBusy] = useState(false);
    const decide = (data: Record<string, string>) =>
        router.put(update(review.id), data, {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
        });

    return (
        <li className="gap-6 border-t py-5 lg:grid lg:grid-cols-[13.75rem_minmax(0,1fr)_auto] lg:items-start">
            <div className="flex gap-3.5">
                <BottleTile
                    {...review.perfume}
                    empty={false}
                    className="w-14 shrink-0"
                />
                <div>
                    <h2 className="font-sans text-base font-medium">
                        {review.perfume.name}
                    </h2>
                    <p className="text-muted-foreground">
                        {review.sizes.map(formatMl).join(', ')}
                    </p>
                    <p>{review.rating} dari 5</p>
                </div>
            </div>
            <div className="mt-3 lg:mt-0">
                <p className="text-lg break-words whitespace-pre-line">
                    {review.body}
                </p>
                <p className="mt-1.5 text-muted-foreground">
                    {review.name}, {formatDate(review.created_at)},{' '}
                    <Link
                        href={show(review.number)}
                        className="underline underline-offset-4"
                    >
                        {review.number}
                    </Link>
                </p>
                {review.reject_reason && (
                    <p>
                        Alasan ditolak:{' '}
                        {REASONS[review.reject_reason as keyof typeof REASONS]}
                    </p>
                )}
                {rejecting && (
                    <form
                        className="mt-5 max-w-130 rounded-md bg-muted px-5 py-6"
                        onSubmit={(event) => {
                            event.preventDefault();
                            decide({
                                status: 'ditolak',
                                reject_reason: reason,
                            });
                        }}
                    >
                        <fieldset>
                            <legend className="font-medium">
                                Pilih alasannya dulu
                            </legend>
                            {Object.entries(REASONS).map(([value, label]) => (
                                <label
                                    key={value}
                                    className="flex min-h-11 cursor-pointer items-center gap-3"
                                >
                                    <input
                                        type="radio"
                                        name={`alasan-${review.id}`}
                                        checked={reason === value}
                                        onChange={() => setReason(value)}
                                        className="size-5 accent-foreground"
                                    />
                                    {label}
                                </label>
                            ))}
                        </fieldset>
                        <div className="mt-2.5 flex items-center gap-5">
                            <button
                                type="submit"
                                disabled={busy}
                                className={button()}
                            >
                                Tolak ulasan
                            </button>
                            <button
                                type="button"
                                onClick={() => setRejecting(false)}
                                className={textLink}
                            >
                                Batal
                            </button>
                        </div>
                    </form>
                )}
            </div>
            {!rejecting && (
                <div className="mt-3.5 flex gap-2.5 lg:mt-0">
                    {status !== 'tampil' && (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => decide({ status: 'tampil' })}
                            className={button()}
                        >
                            Tampilkan
                        </button>
                    )}
                    {status !== 'ditolak' && (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => setRejecting(true)}
                            className={button('line')}
                        >
                            Tolak
                        </button>
                    )}
                </div>
            )}
        </li>
    );
}

export default function Reviews({
    status,
    waiting,
    reviews,
}: {
    status: string;
    waiting: number;
    reviews: {
        data: Review[];
        prev_page_url: string | null;
        next_page_url: string | null;
    };
}) {
    return (
        <>
            <Head title="Ulasan" />
            <AdminTitle
                title="Ulasan"
                sub="Tolak hanya spam dan kata kasar. Ulasan yang kurang bagus tetap ditampilkan."
            />
            <nav
                aria-label="Status ulasan"
                className="mb-6 flex gap-5 border-b md:gap-7"
            >
                {TABS.map(([key, title]) => (
                    <Link
                        key={key}
                        href={index({ query: { status: key } })}
                        aria-current={key === status ? 'page' : undefined}
                        className={cn(
                            'flex min-h-11 items-center border-b-2 border-transparent',
                            key === status && 'border-foreground font-medium',
                        )}
                    >
                        {title}
                        {key === 'menunggu' && waiting > 0 && ` ${waiting}`}
                    </Link>
                ))}
            </nav>
            {reviews.data.length === 0 ? (
                <p className="rounded-md bg-muted p-6">
                    {TABS.find(([key]) => key === status)?.[2]}
                </p>
            ) : (
                <ul>
                    {reviews.data.map((review) => (
                        <Row key={review.id} review={review} status={status} />
                    ))}
                </ul>
            )}
            <div className="mt-3 flex gap-6">
                {reviews.prev_page_url && (
                    <Link href={reviews.prev_page_url} className={textLink}>
                        Lebih baru
                    </Link>
                )}
                {reviews.next_page_url && (
                    <Link href={reviews.next_page_url} className={textLink}>
                        Lebih lama
                    </Link>
                )}
            </div>
        </>
    );
}
