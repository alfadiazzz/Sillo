import type { ReactNode } from 'react';
import { formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

const BUTTONS = {
    dark: 'bg-primary text-primary-foreground hover:bg-[#26332e]',
    gold: 'bg-emas text-foreground hover:bg-[#d4b170]',
    line: 'border border-foreground hover:bg-muted',
    lineOnDark: 'border border-[#ede6d6] text-[#ede6d6] hover:bg-[#ede6d6]/10',
};

/** Tombol toko, untuk <button> maupun <Link>. */
export function button(
    variant: keyof typeof BUTTONS = 'dark',
    className?: string,
): string {
    return cn(
        'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md px-5.5 py-2 text-center font-medium transition-colors disabled:cursor-default disabled:border-transparent disabled:bg-[#d9d3c5] disabled:text-muted-foreground',
        BUTTONS[variant],
        className,
    );
}

export const textLink =
    'inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4 hover:decoration-2 disabled:cursor-default disabled:opacity-60';

/** Tautan di tengah kalimat. Bidang sentuhnya dilebarkan tanpa mengubah jarak baris. */
export const inlineLink =
    '-my-2.5 cursor-pointer py-2.5 font-medium text-foreground underline underline-offset-4 hover:decoration-2';

export const pageTitle =
    'text-[2.5rem] leading-[1.05] text-balance md:text-[4rem]';

export const sectionTitle = 'text-[1.625rem] leading-tight md:text-[2rem]';

/** Pemberitahuan di dalam halaman. `role` diisi saat munculnya perlu dibacakan. */
export function Notice({
    title,
    error = false,
    role,
    className,
    children,
}: {
    title: string;
    error?: boolean;
    role?: 'alert' | 'status';
    className?: string;
    children?: ReactNode;
}) {
    return (
        <div
            role={role}
            className={cn(
                'border-t-2 border-b border-b-border py-4',
                error ? 'border-t-destructive' : 'border-t-foreground',
                className,
            )}
        >
            <p className={cn('font-medium', error && 'text-destructive')}>
                {title}
            </p>
            {children && <div className="mt-0.5">{children}</div>}
        </div>
    );
}

/** Isi di kiri dan ringkasan 416 px di kanan. Di HP bertumpuk. */
export function Columns({
    children,
    aside,
    className,
}: {
    children: ReactNode;
    aside: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'grid gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start lg:gap-16 xl:gap-24',
                className,
            )}
        >
            <div className="min-w-0">{children}</div>
            <aside className="rounded-md bg-muted px-5 py-5.5 md:p-7">
                {aside}
            </aside>
        </div>
    );
}

export type Money = {
    count: number;
    items: number;
    packDiscount: number;
    voucherCode: string | null;
    voucherDiscount: number;
    /** null berarti ongkirnya belum diketahui */
    shipping: number | null;
    courier?: string;
    total: number;
};

export function MoneySummary({
    money,
    shippingText = 'Dihitung di checkout',
}: {
    money: Money;
    shippingText?: string;
}) {
    const rows = [
        [`Barang, ${money.count} decant`, formatRupiah(money.items)],
        money.packDiscount > 0 && [
            'Diskon paket coba',
            `-${formatRupiah(money.packDiscount)}`,
        ],
        money.voucherDiscount > 0 && [
            `Voucher ${money.voucherCode}`,
            `-${formatRupiah(money.voucherDiscount)}`,
        ],
        money.shipping === null
            ? ['Ongkir', shippingText]
            : [
                  `Ongkir${money.courier ? `, ${money.courier}` : ''}`,
                  formatRupiah(money.shipping),
              ],
    ].filter((row): row is [string, string] => Array.isArray(row));

    return (
        <dl className="space-y-2.5">
            {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-5">
                    <dt>{label}</dt>
                    <dd className="text-right">{value}</dd>
                </div>
            ))}
            <div className="mt-4 flex items-baseline justify-between gap-5 border-t border-border pt-3.5">
                <dt className="font-medium">
                    {money.shipping === null ? 'Sementara' : 'Total'}
                </dt>
                <dd className="font-display text-[1.75rem] font-light">
                    {formatRupiah(money.total)}
                </dd>
            </div>
        </dl>
    );
}

export function Stepper({
    value,
    max = 20,
    label,
    dark = false,
    disabled = false,
    onChange,
}: {
    value: number;
    max?: number;
    label: string;
    dark?: boolean;
    disabled?: boolean;
    onChange: (value: number) => void;
}) {
    const step = (delta: number, sign: string, text: string) => (
        <button
            type="button"
            aria-label={`${text} ${label}`}
            disabled={disabled || value + delta < 1 || value + delta > max}
            onClick={() => onChange(value + delta)}
            className="h-full w-11 cursor-pointer text-xl disabled:cursor-default disabled:opacity-40"
        >
            {sign}
        </button>
    );

    return (
        <div
            role="group"
            aria-label={`Jumlah ${label}`}
            className={cn(
                'flex h-12 w-33 shrink-0 items-center rounded-md border',
                dark ? 'border-[#f4efe6]/50' : 'border-input',
            )}
        >
            {step(-1, '−', 'Kurangi')}
            <span aria-live="polite" className="flex-1 text-center font-medium">
                {value}
            </span>
            {step(1, '+', 'Tambah')}
        </div>
    );
}
