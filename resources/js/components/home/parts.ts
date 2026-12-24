/** Bagian botol menurut urutan namanya muncul. */
export const PARTS = [
    { id: 'tutup', name: 'Tutup' },
    { id: 'penyemprot', name: 'Penyemprot' },
    { id: 'cincin', name: 'Cincin' },
    { id: 'kaca', name: 'Kaca' },
    { id: 'label', name: 'Label' },
] as const;

export type PartId = (typeof PARTS)[number]['id'];
