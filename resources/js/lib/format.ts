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

const clock = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
});

const day = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
});

const date = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeZone: 'Asia/Jakarta',
});

/** Tanggal WIB tanpa hari, misalnya "25 Desember 2026". */
export function formatDate(iso: string): string {
    return date.format(new Date(iso));
}

/** Jam WIB, misalnya "18.35". */
export function formatClock(iso: string): string {
    return clock.format(new Date(iso));
}

/** Tanggal WIB, misalnya "Jumat, 25 Desember 2026". */
export function formatDay(iso: string): string {
    return day.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
    return dateTime.format(new Date(iso));
}
