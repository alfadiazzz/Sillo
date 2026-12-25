import Seo from '@/components/seo';
import { router } from '@inertiajs/react';
import { ChevronDown, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import CatalogFilters, { GROUPS } from '@/components/shop/catalog-filters';
import type { Filters, Options } from '@/components/shop/catalog-filters';
import PerfumeCard from '@/components/shop/perfume-card';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatRupiah } from '@/lib/format';
import type { PerfumeCardData } from '@/lib/shop';
import { catalog } from '@/routes';

const TYPING_DELAY = 350;
const PRICE_HASH = '#harga';
const PRICE_ID = { side: 'harga-samping', sheet: 'harga-lembar' };

const NO_FILTERS: Omit<Filters, 'q' | 'urut'> = {
    ukuran: null,
    maks: null,
    aroma: [],
    suasana: [],
    untuk: [],
    ada: false,
};

const linkClass =
    'min-h-11 cursor-pointer font-medium underline underline-offset-4 hover:decoration-2';

/** Hanya pilihan yang berbeda dari bawaan yang masuk ke alamat. */
function toQuery(filters: Filters) {
    return {
        q: filters.q.trim() || undefined,
        ukuran: filters.ukuran ?? undefined,
        maks: filters.maks ?? undefined,
        aroma: filters.aroma,
        suasana: filters.suasana,
        untuk: filters.untuk,
        ada: filters.ada ? '1' : undefined,
        urut: filters.urut === 'terbaru' ? undefined : filters.urut,
    };
}

function activeFilters(filters: Filters, options: Options) {
    const chips: { key: string; label: string; patch: Partial<Filters> }[] = [];

    if (filters.ukuran !== null) {
        chips.push({
            key: 'ukuran',
            label: `${filters.ukuran} ml`,
            patch: { ukuran: null },
        });
    }

    if (filters.maks !== null) {
        chips.push({
            key: 'maks',
            label: `Sampai ${formatRupiah(filters.maks)}`,
            patch: { maks: null },
        });
    }

    for (const [group] of GROUPS) {
        for (const value of filters[group]) {
            chips.push({
                key: `${group}-${value}`,
                label:
                    options[group].find((option) => option.value === value)
                        ?.label ?? value,
                patch: {
                    [group]: filters[group].filter((item) => item !== value),
                },
            });
        }
    }

    if (filters.ada) {
        chips.push({
            key: 'ada',
            label: 'Tanpa yang habis',
            patch: { ada: false },
        });
    }

    return chips;
}

function summary(shown: number, total: number, filtered: boolean) {
    if (total === 0) {
        return 'Koleksinya masih disiapkan, jadi belum ada yang bisa dilihat.';
    }

    return filtered
        ? `${shown} dari ${total} parfum cocok dengan pilihanmu.`
        : `${total} parfum dari rak pribadi, dituang ke 2, 5, atau 10 ml.`;
}

export default function CatalogPage({
    perfumes,
    total,
    filters: applied,
    options,
}: {
    perfumes: PerfumeCardData[];
    total: number;
    filters: Filters;
    options: Options;
}) {
    // Pilihan langsung terlihat di layar, hasilnya menyusul dari server.
    const [filters, setFilters] = useState(applied);
    const [loading, setLoading] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [focusPrice, setFocusPrice] = useState(false);
    const timer = useRef<number>(undefined);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    // "Atur budget" di beranda langsung menuju isian harga.
    useEffect(() => {
        if (window.location.hash !== PRICE_HASH) {
            return;
        }

        if (window.matchMedia('(min-width: 1024px)').matches) {
            document.getElementById(PRICE_ID.side)?.focus();

            return;
        }

        const frame = requestAnimationFrame(() => {
            setFocusPrice(true);
            setSheetOpen(true);
        });

        return () => cancelAnimationFrame(frame);
    }, []);

    const change = (patch: Partial<Filters>, typing = false) => {
        const next = { ...filters, ...patch };
        setFilters(next);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(
            () =>
                router.get(
                    catalog.url({ query: toQuery(next) }),
                    {},
                    {
                        only: ['perfumes', 'total', 'filters'],
                        preserveState: true,
                        preserveScroll: true,
                        replace: true,
                        onStart: () => setLoading(true),
                        onFinish: () => setLoading(false),
                    },
                ),
            typing ? TYPING_DELAY : 0,
        );
    };

    const chips = activeFilters(filters, options);
    const appliedChips = activeFilters(applied, options);
    const clearFilters = () => change(NO_FILTERS);
    const filterProps = { filters, options, onChange: change };

    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-18 md:pt-10 md:pb-28`}>
            <Seo
                title="Koleksi"
                description="Semua parfum di rak Sillo dengan harga decant 2, 5, dan 10 ml. Saring menurut aroma, suasana, ukuran, dan harga."
            />
            <h1 className="text-[2.75rem] leading-none md:text-[5.25rem]">
                Koleksi
            </h1>
            <p role="status" className="mt-2.5 md:mt-4 md:text-xl">
                {summary(
                    perfumes.length,
                    total,
                    applied.q !== '' || appliedChips.length > 0,
                )}
            </p>

            {total > 0 && (
                <div className="mt-6 lg:mt-14 lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-16">
                    <section
                        aria-label="Filter"
                        className="hidden self-start lg:block"
                    >
                        <CatalogFilters
                            {...filterProps}
                            priceId={PRICE_ID.side}
                        />
                    </section>

                    <div>
                        <div className="flex flex-wrap justify-between gap-2.5 lg:gap-6">
                            <form
                                role="search"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    change({});
                                }}
                                className="flex min-h-12 w-full items-center gap-3 rounded-md border border-input px-3.5 focus-within:border-foreground focus-within:ring-1 focus-within:ring-foreground lg:w-auto lg:max-w-120 lg:flex-1"
                            >
                                <Search
                                    aria-hidden="true"
                                    className="size-4.5 shrink-0"
                                    strokeWidth={1.5}
                                />
                                <input
                                    type="search"
                                    aria-label="Cari nama atau merek"
                                    placeholder="Cari nama atau merek"
                                    maxLength={100}
                                    value={filters.q}
                                    onChange={(event) =>
                                        change({ q: event.target.value }, true)
                                    }
                                    className="min-h-11 w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground"
                                />
                            </form>

                            <Sheet
                                open={sheetOpen}
                                onOpenChange={(open) => {
                                    setSheetOpen(open);
                                    setFocusPrice(false);
                                }}
                            >
                                <SheetTrigger className="flex min-h-12 flex-1 cursor-pointer items-center justify-between rounded-md border border-input px-3.5 lg:hidden">
                                    {chips.length > 0
                                        ? `Filter (${chips.length})`
                                        : 'Filter'}
                                    <ChevronDown
                                        aria-hidden="true"
                                        className="size-4.5"
                                        strokeWidth={1.5}
                                    />
                                </SheetTrigger>
                                <SheetContent
                                    side="bottom"
                                    closeButton={false}
                                    onOpenAutoFocus={(event) => {
                                        if (focusPrice) {
                                            event.preventDefault();
                                            document
                                                .getElementById(PRICE_ID.sheet)
                                                ?.focus();
                                        }
                                    }}
                                    className="h-dvh gap-0 lg:hidden"
                                >
                                    <div className="flex items-center justify-between border-b border-border px-5 py-2">
                                        <SheetTitle className="font-display text-[1.75rem] font-light">
                                            Filter
                                        </SheetTitle>
                                        <SheetDescription className="sr-only">
                                            Hasilnya langsung berubah setiap
                                            kali kamu memilih.
                                        </SheetDescription>
                                        <SheetClose className={linkClass}>
                                            Tutup
                                        </SheetClose>
                                    </div>
                                    <div className="flex-1 overflow-y-auto px-5 py-6">
                                        <CatalogFilters
                                            {...filterProps}
                                            priceId={PRICE_ID.sheet}
                                        />
                                    </div>
                                    <div className="flex items-center gap-5 border-t border-border px-5 py-4">
                                        {chips.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={clearFilters}
                                                className={linkClass}
                                            >
                                                Hapus semua
                                            </button>
                                        )}
                                        <SheetClose className="min-h-12 flex-1 cursor-pointer rounded-md bg-primary font-medium text-primary-foreground">
                                            {perfumes.length > 0
                                                ? `Lihat ${perfumes.length} parfum`
                                                : 'Tidak ada yang cocok'}
                                        </SheetClose>
                                    </div>
                                </SheetContent>
                            </Sheet>

                            <div className="relative flex-1 lg:max-w-50">
                                <select
                                    aria-label="Urutkan"
                                    value={filters.urut}
                                    onChange={(event) =>
                                        change({
                                            urut:
                                                event.target.value ===
                                                'termurah'
                                                    ? 'termurah'
                                                    : 'terbaru',
                                        })
                                    }
                                    className="min-h-12 w-full cursor-pointer appearance-none rounded-md border border-input bg-background pr-9 pl-3.5"
                                >
                                    <option value="terbaru">Terbaru</option>
                                    <option value="termurah">
                                        Harga terendah
                                    </option>
                                </select>
                                <ChevronDown
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 right-3.5 size-4.5 -translate-y-1/2"
                                    strokeWidth={1.5}
                                />
                            </div>
                        </div>

                        {chips.length > 0 && (
                            <div className="mt-4 flex flex-wrap items-center gap-2.5 lg:mt-5">
                                {chips.map(({ key, label, patch }) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => change(patch)}
                                        className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md bg-muted px-3 hover:bg-[#e2d9c5] lg:min-h-9"
                                    >
                                        <span className="sr-only">
                                            Hapus filter{' '}
                                        </span>
                                        {label}
                                        <X
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.5}
                                        />
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className={`ml-2 ${linkClass}`}
                                >
                                    Hapus semua
                                </button>
                            </div>
                        )}

                        <div
                            aria-busy={loading}
                            className={`transition-opacity ${loading ? 'opacity-60' : ''}`}
                        >
                            <h2 className="sr-only">Daftar parfum</h2>
                            {perfumes.length > 0 ? (
                                <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 md:gap-y-14 lg:mt-8">
                                    {perfumes.map((perfume) => (
                                        <li key={perfume.id}>
                                            <PerfumeCard
                                                perfume={perfume}
                                                size={
                                                    applied.ukuran === null
                                                        ? undefined
                                                        : applied.ukuran * 10
                                                }
                                            />
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <NothingFound
                                    query={applied.q}
                                    filtered={appliedChips.length > 0}
                                    onClearSearch={() => change({ q: '' })}
                                    onClearFilters={clearFilters}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function NothingFound({
    query,
    filtered,
    onClearSearch,
    onClearFilters,
}: {
    query: string;
    filtered: boolean;
    onClearSearch: () => void;
    onClearFilters: () => void;
}) {
    const byName = query !== '' && !filtered;

    return (
        <div className="mt-14 max-w-xl">
            <h2 className="text-[1.75rem] leading-tight md:text-4xl">
                {byName
                    ? `Tidak ada parfum bernama "${query}"`
                    : 'Tidak ada parfum yang cocok'}
            </h2>
            <p className="mt-3">
                {byName
                    ? 'Periksa ejaannya, atau hapus pencarian untuk melihat semua koleksi.'
                    : 'Kurangi filternya, atau naikkan batas harganya.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-6">
                {query !== '' && (
                    <button
                        type="button"
                        onClick={onClearSearch}
                        className={linkClass}
                    >
                        Hapus pencarian
                    </button>
                )}
                {filtered && (
                    <button
                        type="button"
                        onClick={onClearFilters}
                        className={linkClass}
                    >
                        Hapus semua filter
                    </button>
                )}
            </div>
        </div>
    );
}
