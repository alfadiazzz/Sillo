export type ImageSource = { url: string; width: number };

export type Photo = { id: number; alt: string; sources: ImageSource[] };

/** Kartu parfum di toko. Ukuran dalam persepuluh ml. */
export type PerfumeCardData = {
    id: number;
    slug: string;
    name: string;
    brand: string;
    tagline: string | null;
    color: string | null;
    price: number | null;
    sizes: number[];
    soldOut: boolean;
};

export const srcSet = (sources: ImageSource[]) =>
    sources.map(({ url, width }) => `${url} ${width}w`).join(', ');
