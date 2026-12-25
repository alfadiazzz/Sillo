export type SizeOption = {
    /** Persepuluh ml. */
    size: number;
    price: number | null;
    usage: string | null;
};

export type Scent = {
    id: number;
    name: string;
    brand: string;
    color: string;
    ingredients: string[];
    notes: { top: string | null; middle: string | null; base: string | null };
};

/** Pilihan pembeli yang ikut mengubah adegan. */
export type Choice = { size: number; scent: number };

/** Parfum di bagian koleksi pilihan. */
export type Pick = {
    id: number;
    name: string;
    brand: string;
    tagline: string | null;
    price: number;
    sizes: number[];
    image: {
        alt: string;
        sources: { url: string; width: number }[];
    } | null;
};

/** Parfum di bagian kesan pribadi. Volume dalam persepuluh ml. */
export type Spotlight = {
    name: string;
    brand: string;
    impression: string | null;
    remaining: number;
    initial: number;
};
