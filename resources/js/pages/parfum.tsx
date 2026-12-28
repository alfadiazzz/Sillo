import Seo from '@/components/seo';
import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import ImpressionSource from '@/components/impression-source';
import { BottleScene, BottleTile } from '@/components/shop/bottle';
import BrandVideo from '@/components/shop/brand-video';
import type { BrandVideoData } from '@/components/shop/brand-video';
import PerfumeCard from '@/components/shop/perfume-card';
import { button, Stepper, textLink } from '@/components/shop/ui';
import VolumeGauge from '@/components/volume-gauge';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatDate, formatMl, formatRupiah } from '@/lib/format';
import { srcSet } from '@/lib/shop';
import type { PerfumeCardData, Photo } from '@/lib/shop';
import { catalog } from '@/routes';
import { show as showCart, store as addToCart } from '@/routes/cart';
import { show as waitlist } from '@/routes/waitlist';
import { destroy as unsave, store as save } from '@/routes/wishlist';

/** Volume dalam persepuluh ml. */
type Size = { size: number; price: number; available: number };

type Perfume = {
    id: number;
    name: string;
    brand: string;
    tagline: string | null;
    concentration: string | null;
    release_year: number | null;
    impression: string | null;
    best_for: string | null;
    longevity: string | null;
    notes_source_url: string | null;
    color: string | null;
    notes: { top: string | null; middle: string | null; base: string | null };
    sizes: Size[];
    bottles: {
        count: number;
        remaining: number;
        initial: number;
        batches: string[];
    } | null;
    photos: Photo[];
    video: BrandVideoData | null;
};

type Reviews = {
    count: number;
    average: number | null;
    items: {
        id: number;
        name: string;
        rating: number;
        body: string;
        sizes: number[];
        boughtAt: string;
    }[];
};

const list = new Intl.ListFormat('id-ID', { type: 'conjunction' });
const titleClass = 'text-[2.125rem] leading-[1.12] md:text-[3.5rem]';

const NOTES = [
    ['top', 'Top notes', 'Tercium pertama, lalu cepat hilang'],
    ['middle', 'Middle notes', 'Muncul setelahnya, inti wanginya'],
    ['base', 'Base notes', 'Yang tertinggal paling lama'],
] as const;

function Section({
    muted = false,
    children,
}: {
    muted?: boolean;
    children: ReactNode;
}) {
    return (
        <section className={muted ? 'bg-muted' : undefined}>
            <div className={`${SHOP_CONTAINER} py-16 md:py-28`}>{children}</div>
        </section>
    );
}

type Added = { size: number; quantity: number; price: number };

function AddedPanel({
    perfume,
    added,
    onClose,
}: {
    perfume: Perfume;
    added: Added;
    onClose: () => void;
}) {
    return (
        <div
            role="status"
            className="absolute inset-x-5 top-16 z-10 rounded-md bg-background p-5 text-foreground shadow-lg md:top-21 md:right-12 md:left-auto md:w-100 xl:right-20"
        >
            <p className="font-medium">Sudah masuk keranjang</p>
            <div className="mt-3.5 flex items-center gap-3.5">
                <BottleTile
                    name={perfume.name}
                    brand={perfume.brand}
                    color={perfume.color}
                    empty={false}
                    className="w-14 shrink-0"
                />
                <div>
                    <p className="font-medium">{perfume.name}</p>
                    <p className="text-muted-foreground">
                        {formatMl(added.size)}, {added.quantity} decant
                    </p>
                    <p>{formatRupiah(added.price * added.quantity)}</p>
                </div>
            </div>
            <div className="mt-4.5 flex items-center gap-4.5">
                <Link href={showCart()} className={button('dark', 'flex-1')}>
                    Lihat keranjang
                </Link>
                <button type="button" onClick={onClose} className={textLink}>
                    Lanjut memilih
                </button>
            </div>
        </div>
    );
}

function SizePicker({
    perfumeId,
    sizes,
    onAdded,
}: {
    perfumeId: number;
    sizes: Size[];
    onAdded: (added: Added) => void;
}) {
    const { salesClosed, showcase, waitlistOpen, errors } = usePage().props;
    const [quantity, setQuantity] = useState(1);
    const [busy, setBusy] = useState(false);
    const buyable = sizes.filter(({ available }) => available > 0);
    const [chosen, setChosen] = useState(
        (buyable.find(({ size }) => size === 50) ?? buyable[0])?.size,
    );
    const current = buyable.find(({ size }) => size === chosen);

    return (
        <>
            <h2 className="mt-6 font-sans font-medium md:mt-9">
                Ukuran decant
            </h2>
            <div
                role="group"
                aria-label="Ukuran decant"
                className="mt-3 flex max-w-104 gap-2.5"
            >
                {sizes.map(({ size, price, available }) => {
                    const selected = size === chosen;

                    return (
                        <button
                            key={size}
                            type="button"
                            aria-pressed={selected}
                            disabled={available === 0}
                            onClick={() => {
                                setChosen(size);
                                setQuantity(1);
                            }}
                            className={`min-h-17 flex-1 rounded-md border px-3 py-2 text-left leading-[1.45] transition-colors md:px-4 ${
                                selected
                                    ? 'border-[#f4efe6] bg-[#f4efe6] text-foreground'
                                    : 'border-[#f4efe6]/50 enabled:cursor-pointer enabled:hover:border-[#f4efe6] enabled:hover:bg-[#f4efe6]/10 disabled:border-dashed disabled:border-[#f4efe6]/30 disabled:text-[#ede6d6]/60'
                            }`}
                        >
                            <span className="flex items-center gap-2 font-medium">
                                {selected && (
                                    <svg
                                        aria-hidden="true"
                                        viewBox="0 0 12 10"
                                        className="w-3 shrink-0 fill-none stroke-current stroke-2"
                                    >
                                        <path d="M1 5.5 4.2 8.5 11 1" />
                                    </svg>
                                )}
                                <span
                                    className={
                                        available === 0
                                            ? 'line-through'
                                            : undefined
                                    }
                                >
                                    {formatMl(size)}
                                </span>
                            </span>
                            <span className="block text-[0.9375rem] md:text-base">
                                {available > 0 ? formatRupiah(price) : 'Habis'}
                            </span>
                        </button>
                    );
                })}
            </div>
            <p aria-live="polite" className="mt-3.5 max-w-104 text-[#d9d5c7]">
                {current
                    ? `Tersisa ${current.available} decant ${formatMl(current.size)}`
                    : 'Isi botolnya tidak cukup lagi untuk satu decant. Simpan parfum ini supaya mudah kamu cek lagi.'}
            </p>
            {current && (
                <p aria-live="polite" className="mt-4 md:mt-5">
                    <span className="font-display text-[2.25rem] leading-none font-light md:text-[2.75rem]">
                        {formatRupiah(current.price * quantity)}
                    </span>
                    {quantity > 1 && (
                        <span className="ml-3 text-[#d9d5c7]">
                            {quantity} x {formatRupiah(current.price)}
                        </span>
                    )}
                </p>
            )}
            {current && salesClosed && (
                <>
                    <p className="mt-5 font-medium">
                        {showcase
                            ? 'Sillo belum dibuka'
                            : 'Penjualan sedang ditutup'}
                        , jadi parfum ini belum bisa dipesan.
                    </p>
                    {waitlistOpen && (
                        <Link
                            href={waitlist()}
                            className={button('gold', 'mt-4 w-fit')}
                        >
                            Kabari aku saat buka
                        </Link>
                    )}
                </>
            )}
            {current && !salesClosed && (
                <div className="mt-4 flex max-w-104 gap-2.5 md:mt-5">
                    {current.available > 1 && (
                        <Stepper
                            dark
                            value={quantity}
                            max={Math.min(20, current.available)}
                            label={`decant ${formatMl(current.size)}`}
                            disabled={busy}
                            onChange={setQuantity}
                        />
                    )}
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                            router.post(
                                addToCart(),
                                {
                                    perfume: perfumeId,
                                    size: current.size,
                                    quantity,
                                },
                                {
                                    preserveScroll: true,
                                    onStart: () => setBusy(true),
                                    onFinish: () => setBusy(false),
                                    onSuccess: () => {
                                        onAdded({ ...current, quantity });
                                        setQuantity(1);
                                    },
                                },
                            )
                        }
                        className={button('gold', 'flex-1 px-2')}
                    >
                        Masukkan keranjang
                    </button>
                </div>
            )}
            {errors.quantity && (
                <p role="alert" className="mt-3 max-w-104">
                    {errors.quantity}
                </p>
            )}
        </>
    );
}

function WishButton({
    id,
    wished,
    soldOut,
}: {
    id: number;
    wished: boolean;
    soldOut: boolean;
}) {
    const [busy, setBusy] = useState(false);

    return (
        <button
            type="button"
            disabled={busy}
            onClick={() =>
                router.visit(wished ? unsave(id) : save(id), {
                    preserveScroll: true,
                    onStart: () => setBusy(true),
                    onFinish: () => setBusy(false),
                })
            }
            className={
                soldOut
                    ? button('lineOnDark', 'mt-7 w-full max-w-104')
                    : `mt-3 ${textLink}`
            }
        >
            {wished ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
        </button>
    );
}

function Hero({ perfume, wished }: { perfume: Perfume; wished: boolean }) {
    const soldOut = perfume.sizes.every(({ available }) => available === 0);
    const [added, setAdded] = useState<Added | null>(null);
    // Satu notes terdepan dari tiap lapisan. Daftar lengkapnya ada di bagian notes.
    const mainNotes = NOTES.map(([key]) =>
        perfume.notes[key]?.split(',')[0].trim(),
    ).filter(Boolean);
    const summary = [
        ['Notes utama', mainNotes.join(', ')],
        ['Cocok dipakai', perfume.best_for],
    ].filter(([, value]) => value);

    return (
        <section className="relative min-h-svh overflow-hidden bg-[#1f2925] text-[#ede6d6] lg:flex lg:min-h-[max(48.75rem,43vw,100svh)] lg:items-center">
            {added && (
                <AddedPanel
                    perfume={perfume}
                    added={added}
                    onClose={() => setAdded(null)}
                />
            )}
            <div className="relative h-115 overflow-hidden lg:absolute lg:inset-0 lg:h-full">
                <BottleScene
                    name={perfume.name}
                    brand={perfume.brand}
                    color={perfume.color}
                    empty={soldOut}
                    className="left-1/2 lg:left-[70%] xl:left-[66%]"
                />
                {/* Meja dan petak cahaya di belakang area beli digelapkan supaya tulisannya mudah dibaca. */}
                <div className="absolute inset-0 hidden bg-linear-to-r from-[#08110b] from-38% to-transparent to-58% lg:block" />
            </div>
            <div
                className={`relative ${SHOP_CONTAINER} pt-7 pb-10 lg:pt-28 lg:pb-10`}
            >
                <div className="lg:max-w-[45%]">
                    <nav aria-label="Lokasi halaman">
                        <ol className="flex flex-wrap gap-x-1.5 text-[0.9375rem] text-[#d9d5c7] md:text-base">
                            <li>
                                <Link
                                    href={catalog()}
                                    className="-my-2.5 py-2.5 underline-offset-4 hover:underline"
                                >
                                    Koleksi
                                </Link>
                            </li>
                            <li aria-hidden="true">/</li>
                            <li aria-current="page">{perfume.name}</li>
                        </ol>
                    </nav>
                    <h1 className="mt-2.5 text-[2.75rem] leading-none text-balance md:mt-4 md:text-[5.25rem]">
                        {perfume.name}
                    </h1>
                    <p className="mt-2 text-[1.0625rem] md:mt-3 md:text-xl">
                        {[perfume.brand, perfume.concentration]
                            .filter(Boolean)
                            .join(', ')}
                    </p>
                    {perfume.tagline && (
                        <p className="mt-3.5 max-w-105 text-[1.0625rem] md:mt-6 md:text-xl">
                            {perfume.tagline}
                        </p>
                    )}
                    {summary.length > 0 && (
                        <dl className="mt-4 max-w-105 space-y-1 md:mt-5">
                            {summary.map(([label, value]) => (
                                <div key={label}>
                                    <dt className="inline text-[#d9d5c7]">
                                        {label}:{' '}
                                    </dt>
                                    <dd className="inline">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    <SizePicker
                        key={perfume.id}
                        perfumeId={perfume.id}
                        sizes={perfume.sizes}
                        onAdded={setAdded}
                    />
                    <WishButton
                        id={perfume.id}
                        wished={wished}
                        soldOut={soldOut}
                    />
                </div>
            </div>
        </section>
    );
}

function SourceBottle({
    perfume,
    bottles,
}: {
    perfume: Perfume;
    bottles: NonNullable<Perfume['bottles']>;
}) {
    const [main, ...others] = perfume.photos;
    const several = bottles.count > 1;

    return (
        <Section>
            <div
                className={`grid gap-9 lg:items-center lg:gap-20 ${main ? 'lg:grid-cols-2' : ''}`}
            >
                <div className="flex items-center gap-6 md:gap-12">
                    <VolumeGauge
                        remaining={bottles.remaining}
                        initial={bottles.initial}
                        captionClassName="sr-only"
                        className="h-50 shrink-0 md:h-85"
                    />
                    <div>
                        <h2 className={titleClass}>
                            Sisa sekitar {Math.round(bottles.remaining / 10)}{' '}
                            dari {formatMl(bottles.initial)}
                        </h2>
                        <p className="mt-4 max-w-96 md:text-lg">
                            {several
                                ? `Totalnya dari ${bottles.count} botol. Semua decant ${perfume.name} dituang dari sana, dan satu decant selalu dari satu botol.`
                                : `Ini botol asalnya. Semua decant ${perfume.name} dituang dari sini, dan satu decant selalu dari satu botol.`}
                        </p>
                        {bottles.batches.length > 0 && (
                            <p className="mt-3 text-muted-foreground">
                                Kode batch: {bottles.batches.join(', ')}
                            </p>
                        )}
                    </div>
                </div>
                {main && (
                    <div className="grid gap-3">
                        <img
                            src={main.sources[0]?.url}
                            srcSet={srcSet(main.sources)}
                            sizes="(min-width: 1024px) 38rem, 92vw"
                            alt={main.alt}
                            loading="lazy"
                            className="aspect-[4/3] w-full rounded-md object-cover"
                        />
                        {others.length > 0 && (
                            <ul className="grid grid-cols-3 gap-3">
                                {others.map((photo) => (
                                    <li key={photo.id}>
                                        <a
                                            href={photo.sources.at(-1)?.url}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <img
                                                src={photo.sources[0]?.url}
                                                srcSet={srcSet(photo.sources)}
                                                sizes="(min-width: 1024px) 12rem, 30vw"
                                                alt={photo.alt}
                                                loading="lazy"
                                                className="aspect-square w-full rounded-md object-cover"
                                            />
                                            <span className="sr-only">
                                                (buka ukuran besar di tab baru)
                                            </span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </Section>
    );
}

function Impression({ perfume }: { perfume: Perfume }) {
    const rows = [
        ['Cocok dipakai', perfume.best_for],
        [
            'Ketahanan menurut pembeli',
            perfume.longevity &&
                `${perfume.longevity.replace(/\.$/, '')}. Di kulitmu bisa berbeda.`,
        ],
    ].filter(([, value]) => value);

    if (!perfume.impression && rows.length === 0) {
        return null;
    }

    return (
        <Section muted>
            <div className="grid gap-8 lg:grid-cols-[7fr_4fr] lg:items-end lg:gap-28">
                <div>
                    <h2 className="font-sans text-lg font-medium">
                        Kesan pemilik parfum
                    </h2>
                    {perfume.impression && (
                        <p className="mt-3.5 font-display text-[1.5625rem] leading-[1.28] font-light text-pretty md:mt-5.5 md:text-[2.375rem]">
                            {perfume.impression}
                        </p>
                    )}
                    <ImpressionSource className="mt-4 md:mt-6" />
                </div>
                {rows.length > 0 && (
                    <dl>
                        {rows.map(([label, value]) => (
                            <div
                                key={label}
                                className="border-t border-border py-4"
                            >
                                <dt className="text-muted-foreground">
                                    {label}
                                </dt>
                                <dd className="mt-0.5">{value}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </div>
        </Section>
    );
}

function Notes({ perfume }: { perfume: Perfume }) {
    const notes = NOTES.filter(([key]) => perfume.notes[key]);

    if (notes.length === 0) {
        return null;
    }

    const source = perfume.notes_source_url;

    return (
        <Section>
            <h2 className={titleClass}>Dari semprotan pertama</h2>
            <dl className="mt-7 border-b border-border md:mt-14">
                {notes.map(([key, label, meaning]) => (
                    <div
                        key={key}
                        className="border-t border-border py-5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-baseline md:gap-8 md:py-8"
                    >
                        <dt>
                            <span className="block font-medium md:text-lg">
                                {label}
                            </span>
                            <span className="text-muted-foreground">
                                {meaning}
                            </span>
                        </dt>
                        <dd className="mt-2.5 font-display text-2xl leading-tight font-light md:mt-0 md:text-4xl">
                            {perfume.notes[key]}
                        </dd>
                    </div>
                ))}
            </dl>
            <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-muted-foreground">
                {source && (
                    <p>
                        Notes diambil dari{' '}
                        <a
                            href={source}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-foreground underline underline-offset-4 hover:decoration-2"
                        >
                            {new URL(source).hostname.replace(/^www\./, '')}
                            <span className="sr-only"> (tab baru)</span>
                        </a>
                    </p>
                )}
                {perfume.release_year && (
                    <p>Dirilis tahun {perfume.release_year}</p>
                )}
            </div>
        </Section>
    );
}

function Reviews({ perfume, reviews }: { perfume: Perfume; reviews: Reviews }) {
    return (
        <Section muted={!perfume.video}>
            <div className="grid gap-7 lg:grid-cols-[26rem_minmax(0,1fr)] lg:gap-24">
                <div>
                    <h2 className="text-[1.625rem] leading-tight md:text-[2.75rem]">
                        Kata yang sudah membeli
                    </h2>
                    {reviews.average !== null && (
                        <p className="mt-3.5 md:text-lg">
                            {reviews.average.toLocaleString('id-ID')} dari 5,
                            dari {reviews.count} ulasan
                        </p>
                    )}
                    <p className="mt-3.5 text-muted-foreground">
                        Hanya pembeli yang pesanannya selesai yang bisa menulis
                        ulasan.
                    </p>
                </div>
                {reviews.items.length === 0 ? (
                    <p className="border-t py-5 md:text-lg">
                        Belum ada ulasan untuk {perfume.name}.
                    </p>
                ) : (
                    <ul>
                        {reviews.items.map((review) => (
                            <li key={review.id} className="border-t py-5">
                                <div className="flex justify-between gap-4">
                                    <p className="font-medium">{review.name}</p>
                                    <p className="whitespace-nowrap">
                                        {review.rating} dari 5
                                    </p>
                                </div>
                                <p className="text-[0.9375rem] text-muted-foreground">
                                    Beli{' '}
                                    {review.sizes.map(formatMl).join(' dan ')},{' '}
                                    {formatDate(review.boughtAt)}
                                </p>
                                <p className="mt-2.5 break-words whitespace-pre-line md:text-lg">
                                    {review.body}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </Section>
    );
}

export default function PerfumePage({
    perfume,
    wished,
    reviews,
    schema,
    similar,
}: {
    perfume: Perfume;
    wished: boolean;
    reviews: Reviews;
    schema: Record<string, unknown>;
    similar: PerfumeCardData[];
}) {
    const sizes = list.format(
        perfume.sizes.map(({ size }) => String(size / 10)),
    );

    return (
        <>
            <Seo
                title={`${perfume.name}, ${perfume.brand}`}
                description={`Decant ${perfume.name} dari ${perfume.brand}, ${sizes} ml, dituang dari botol asli. ${perfume.tagline ?? ''}`.trim()}
                image={perfume.photos[0]?.sources.at(-1)?.url}
                schema={schema}
            />
            <Hero key={perfume.id} perfume={perfume} wished={wished} />
            {perfume.bottles && (
                <SourceBottle perfume={perfume} bottles={perfume.bottles} />
            )}
            <Impression perfume={perfume} />
            <Notes perfume={perfume} />
            {perfume.video && (
                <Section muted>
                    <BrandVideo
                        key={perfume.id}
                        brand={perfume.brand}
                        video={perfume.video}
                    />
                </Section>
            )}
            <Reviews perfume={perfume} reviews={reviews} />
            {similar.length > 0 && (
                <Section>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
                        <h2 className={titleClass}>Wanginya berdekatan</h2>
                        <Link
                            href={catalog()}
                            className="flex min-h-11 items-center font-medium underline underline-offset-4 hover:decoration-2"
                        >
                            Lihat semua koleksi
                        </Link>
                    </div>
                    <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 md:mt-12 md:gap-x-6 lg:grid-cols-4">
                        {similar.map((card) => (
                            <li key={card.id}>
                                <PerfumeCard perfume={card} />
                            </li>
                        ))}
                    </ul>
                </Section>
            )}
        </>
    );
}
