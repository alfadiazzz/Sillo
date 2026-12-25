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

/** Alamat tersimpan. `place` berbentuk sama dengan hasil pencarian tujuan. */
export type Address = {
    id: number;
    label: string;
    name: string;
    phone: string;
    address: string;
    is_main: boolean;
    place: { label: string; token: string; served: boolean };
};

export type CartLine = {
    key: string;
    name: string;
    brand: string;
    slug: string | null;
    color: string | null;
    size: number;
    quantity: number;
    price: number;
    seenPrice: number;
    soldOut: boolean;
};

export type CartPack = {
    key: string;
    name: string;
    perfumes: CartLine[];
    /** harga sebelum diskon paket */
    total: number;
    price: number;
    seenTotal: number;
    soldOut: boolean;
};

export type CartData = {
    lines: CartLine[];
    packs: CartPack[];
    count: number;
    itemsTotal: number;
    packDiscount: number;
    voucher: { code: string; label: string; problem: string | null } | null;
    voucherDiscount: number;
    total: number;
    soldOut: boolean;
};

export const cartMoney = (cart: CartData, shipping: number | null = null) => ({
    count: cart.count,
    items: cart.itemsTotal,
    packDiscount: cart.packDiscount,
    voucherCode: cart.voucher?.code ?? null,
    voucherDiscount: cart.voucherDiscount,
    shipping,
    total: cart.total + (shipping ?? 0),
});
