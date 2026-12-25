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
