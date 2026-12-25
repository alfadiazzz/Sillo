import type { ImageSource, PerfumeCardData } from '@/lib/shop';

export type SizeOption = {
    /** Persepuluh ml. */
    size: number;
    price: number | null;
    usage: string | null;
};

export type Scent = {
    id: number;
    slug: string;
    name: string;
    brand: string;
    color: string;
    ingredients: string[];
    notes: { top: string | null; middle: string | null; base: string | null };
};

/** Pilihan pembeli yang ikut mengubah adegan. */
export type Choice = { size: number; scent: number };

/** Parfum di bagian koleksi pilihan. */
export type Pick = PerfumeCardData & {
    price: number;
    image: { alt: string; sources: ImageSource[] } | null;
};

/** Parfum di bagian kesan pemilik parfum. Volume dalam persepuluh ml. */
export type Spotlight = {
    slug: string;
    name: string;
    brand: string;
    impression: string | null;
    remaining: number;
    initial: number;
};
