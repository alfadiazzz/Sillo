import Seo from '@/components/seo';
import { Link, router, usePage } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BottleTile } from '@/components/shop/bottle';
import { button, Columns, sectionTitle, textLink } from '@/components/shop/ui';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatRupiah } from '@/lib/format';
import { perfume as perfumePage } from '@/routes';
import { store } from '@/routes/pack';

type Perfume = {
    id: number;
    slug: string;
    name: string;
    brand: string;
    color: string | null;
    price: number;
    soldOut: boolean;
};
type Bundle = { id: number; name: string; perfumes: number[]; names: string[] };

const SIZE = 5;

export default function SamplePackPage({
    perfumes,
    bundles,
    discount,
}: {
    perfumes: Perfume[];
    bundles: Bundle[];
    discount: number;
}) {
    const { errors } = usePage().props;
    const [picked, setPicked] = useState<number[]>([]);
    const [adding, setAdding] = useState(false);
    const [panelVisible, setPanelVisible] = useState(false);
    const panel = useRef<HTMLDivElement>(null);
    // Parfum yang habis setelah gagal dikirim ikut lepas dari pilihan.
    const chosen = picked
        .map((id) => perfumes.find((perfume) => perfume.id === id))
        .filter((perfume) => perfume !== undefined)
        .filter(({ soldOut }) => !soldOut);
    const full = chosen.length === SIZE;
    const subtotal = chosen.reduce((sum, { price }) => sum + price, 0);
    const cut = full ? Math.round((subtotal * discount) / 100) : 0;

    useEffect(() => {
        if (!panel.current) {
            return;
        }

        const observer = new IntersectionObserver(([entry]) =>
            setPanelVisible(entry.isIntersecting),
        );
        observer.observe(panel.current);

        return () => observer.disconnect();
    }, []);

    const showPanel = () => {
        panel.current?.scrollIntoView({ block: 'start' });
        panel.current?.focus({ preventScroll: true });
    };
    const remove = (id: number) =>
        setPicked(picked.filter((item) => item !== id));

    return (
        <>
            <Seo
                title="Paket coba"
                description="Pilih lima parfum berbeda, masing-masing 2 ml, coba di rumah, lalu tentukan favoritmu."
            />
            <section className="relative h-160 overflow-hidden bg-foreground text-[#ede6d6] md:h-192 lg:h-140">
                <picture>
                    <source
                        media="(max-width: 767px)"
                        srcSet="/images/halaman/paket-tegak.webp"
                    />
                    <source
                        media="(max-width: 1023px)"
                        srcSet="/images/beranda/paket-sedang.webp"
                    />
                    <img
                        src="/images/halaman/paket-lebar.webp"
                        alt="Lima botol decant 2 ml"
                        fetchPriority="high"
                        className="absolute inset-0 size-full object-cover object-[70%_center]"
                    />
                </picture>
                <div
                    className={`${SHOP_CONTAINER} relative pt-21 md:pt-28 lg:pt-48`}
                >
                    <h1 className="max-w-160 text-4xl leading-[1.08] md:text-[4rem]">
                        Lima wangi,
                        <br />
                        masing-masing 2 ml
                    </h1>
                    <p className="mt-3 max-w-115 md:mt-4.5 md:text-xl">
                        Pilih lima parfum berbeda, coba di rumah, lalu tentukan
                        favoritmu.
                    </p>
                </div>
            </section>
            <div className={`${SHOP_CONTAINER} pt-10 pb-24 md:pt-16 md:pb-28`}>
                <Columns
                    aside={
                        <div
                            ref={panel}
                            tabIndex={-1}
                            className="scroll-mt-6 outline-none"
                        >
                            <h2 className={sectionTitle}>Paketmu</h2>
                            <p role="status">
                                {chosen.length} dari {SIZE} dipilih
                            </p>
                            <ul>
                                {Array.from({ length: SIZE }, (_, i) => {
                                    const perfume = chosen[i];

                                    return (
                                        <li
                                            key={perfume?.id ?? `kosong-${i}`}
                                            className="mt-3 flex min-h-15 items-center gap-3.5"
                                        >
                                            {perfume ? (
                                                <>
                                                    <BottleTile
                                                        name={perfume.name}
                                                        brand={perfume.brand}
                                                        color={perfume.color}
                                                        empty={false}
                                                        className="w-12 shrink-0"
                                                    />
                                                    <span className="flex-1 font-medium">
                                                        {perfume.name}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        aria-label={`Lepas ${perfume.name}`}
                                                        onClick={() =>
                                                            remove(perfume.id)
                                                        }
                                                        className={textLink}
                                                    >
                                                        Lepas
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <span className="h-15 w-12 shrink-0 rounded-md border border-dashed border-input" />
                                                    <span className="text-muted-foreground">
                                                        Belum dipilih
                                                    </span>
                                                </>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                            <dl className="mt-5 space-y-2.5 border-t pt-5">
                                <div className="flex justify-between gap-5">
                                    <dt>Barang, {chosen.length} decant 2 ml</dt>
                                    <dd>{formatRupiah(subtotal)}</dd>
                                </div>
                                {discount > 0 && (
                                    <div className="flex justify-between gap-5">
                                        <dt>Diskon paket {discount}%</dt>
                                        <dd>
                                            {full
                                                ? `-${formatRupiah(cut)}`
                                                : 'Setelah lengkap'}
                                        </dd>
                                    </div>
                                )}
                                <div className="flex items-baseline justify-between gap-5 border-t pt-3.5">
                                    <dt className="font-medium">Harga paket</dt>
                                    <dd className="font-display text-[1.75rem] font-light">
                                        {formatRupiah(subtotal - cut)}
                                    </dd>
                                </div>
                            </dl>
                            {(errors.pack || errors.perfumes) && (
                                <p
                                    role="alert"
                                    className="mt-4 text-destructive"
                                >
                                    {errors.pack ?? errors.perfumes}
                                </p>
                            )}
                            <button
                                type="button"
                                disabled={!full || adding}
                                onClick={() =>
                                    router.post(
                                        store(),
                                        {
                                            perfumes: chosen.map(
                                                ({ id }) => id,
                                            ),
                                        },
                                        {
                                            preserveScroll: 'errors',
                                            onStart: () => setAdding(true),
                                            onFinish: () => setAdding(false),
                                        },
                                    )
                                }
                                className={button('dark', 'mt-5 w-full')}
                            >
                                {full
                                    ? 'Masukkan keranjang'
                                    : `Pilih ${SIZE - chosen.length} lagi`}
                            </button>
                        </div>
                    }
                >
                    {bundles.length > 0 && (
                        <section className="mb-8 md:mb-12">
                            <h2 className={sectionTitle}>Susunan dari Sillo</h2>
                            <ul className="mt-4 border-b">
                                {bundles.map((bundle) => (
                                    <li
                                        key={bundle.id}
                                        className="border-t py-5 md:flex md:items-center md:justify-between md:gap-10 md:py-6"
                                    >
                                        <div>
                                            <h3 className="text-[1.625rem]">
                                                {bundle.name}
                                            </h3>
                                            <p className="text-muted-foreground">
                                                {bundle.names.join(', ')}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Pakai ${bundle.name}`}
                                            onClick={() => {
                                                setPicked(bundle.perfumes);
                                                showPanel();
                                            }}
                                            className={button(
                                                'line',
                                                'mt-3.5 shrink-0 md:mt-0',
                                            )}
                                        >
                                            Pakai paket ini
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                    <h2 className={sectionTitle}>
                        {bundles.length > 0
                            ? 'Atau pilih sendiri'
                            : 'Pilih lima parfum'}
                    </h2>
                    {perfumes.filter(({ soldOut }) => !soldOut).length <
                        SIZE && (
                        <p className="mt-3">
                            Parfum yang ada dalam 2 ml belum cukup untuk satu
                            paket. Coba lagi nanti, atau beli satuan dari
                            koleksi.
                        </p>
                    )}
                    <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-11">
                        {perfumes.map((perfume) => {
                            const on = chosen.includes(perfume);

                            return (
                                <li key={perfume.id} className="flex flex-col">
                                    <BottleTile
                                        name={perfume.name}
                                        brand={perfume.brand}
                                        color={perfume.color}
                                        empty={perfume.soldOut}
                                    />
                                    <h3 className="mt-3 text-xl leading-tight md:text-2xl">
                                        <Link
                                            href={perfumePage(perfume.slug)}
                                            className="underline-offset-4 hover:underline"
                                        >
                                            {perfume.name}
                                        </Link>
                                    </h3>
                                    <p className="text-[0.9375rem] text-muted-foreground">
                                        {perfume.brand}
                                    </p>
                                    <p className="mt-1 mb-2.5">
                                        {perfume.soldOut
                                            ? 'Habis'
                                            : formatRupiah(perfume.price)}
                                    </p>
                                    <button
                                        type="button"
                                        aria-pressed={on}
                                        aria-label={`Pilih ${perfume.name}`}
                                        disabled={
                                            perfume.soldOut || (full && !on)
                                        }
                                        onClick={() =>
                                            on
                                                ? remove(perfume.id)
                                                : setPicked([
                                                      ...chosen.map(
                                                          ({ id }) => id,
                                                      ),
                                                      perfume.id,
                                                  ])
                                        }
                                        className={button(
                                            on ? 'dark' : 'line',
                                            'mt-auto w-full px-2',
                                        )}
                                    >
                                        {on && (
                                            <Check
                                                aria-hidden="true"
                                                className="size-4.5"
                                            />
                                        )}
                                        {perfume.soldOut
                                            ? 'Habis'
                                            : on
                                              ? 'Dipilih'
                                              : full
                                                ? 'Paket penuh'
                                                : 'Pilih'}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </Columns>
            </div>
            {chosen.length > 0 && !panelVisible && (
                <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 border-t bg-muted px-5 py-3.5 lg:hidden">
                    <div>
                        <p className="font-medium">
                            {chosen.length} dari {SIZE} dipilih
                        </p>
                        <p className="text-muted-foreground">
                            {formatRupiah(subtotal - cut)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={showPanel}
                        className={button()}
                    >
                        Lihat paketmu
                    </button>
                </div>
            )}
        </>
    );
}
