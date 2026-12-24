export const SIZES = [20, 50, 100] as const;

const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });

const dateTime = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
});

/** Volume dari server selalu dalam persepuluh ml. */
export function formatMl(tenths: number): string {
    return `${number.format(tenths / 10)} ml`;
}

export function formatDelta(tenths: number): string {
    return `${tenths > 0 ? '+' : ''}${formatMl(tenths)}`;
}

export function formatRupiah(amount: number): string {
    return `Rp${number.format(amount)}`;
}

export function formatDateTime(iso: string): string {
    return dateTime.format(new Date(iso));
}
