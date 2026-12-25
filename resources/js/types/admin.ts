export type Tag = {
    id: number;
    type: 'aroma' | 'suasana' | 'kegunaan';
    name: string;
    perfumes_count?: number;
};

export type Photo = {
    id: number;
    alt: string;
    status: 'menunggu' | 'siap' | 'gagal';
    width: number | null;
    height: number | null;
    sources: { width: number; url: string }[];
};

export type Bottle = {
    id: number;
    perfume_id: number;
    initial_volume: number;
    remaining: number;
    reserved: number;
    purchase_price: number;
    batch_code: string | null;
    status: 'aktif' | 'nonaktif';
};

export type Movement = {
    id: number;
    type: 'masuk' | 'dipesan' | 'dilepas' | 'dituang' | 'koreksi';
    remaining_delta: number;
    reserved_delta: number;
    remaining_after: number;
    reserved_after: number;
    reason: string | null;
    created_at: string;
    user: string | null;
    order: string | null;
};

export type PerfumeDetail = {
    id: number;
    name: string;
    slug: string;
    brand: string;
    tagline: string | null;
    gender: string;
    concentration: string | null;
    release_year: number | null;
    top_notes: string | null;
    middle_notes: string | null;
    base_notes: string | null;
    impression: string | null;
    best_for: string | null;
    longevity: string | null;
    official_video_url: string | null;
    notes_source_url: string | null;
    is_visible: boolean;
    scene_color: string | null;
    scene_ingredients: string[] | null;
    prices: Record<string, number>;
    tags: number[];
};

export type IngredientOption = { value: string; label: string };
