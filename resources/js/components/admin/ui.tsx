import type { ComponentProps, ReactNode } from 'react';
import { controlClass } from '@/components/field';
import { cn } from '@/lib/utils';

export function AdminTitle({
    title,
    sub,
    children,
}: {
    title: string;
    sub?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-10 print:hidden">
            <div>
                <h1 className="text-4xl leading-[1.08] md:text-5xl">{title}</h1>
                {sub && <p className="mt-2 text-muted-foreground">{sub}</p>}
            </div>
            {children}
        </div>
    );
}

export const adminHeading = 'text-2xl md:text-[1.75rem]';

export function Select({ className, ...props }: ComponentProps<'select'>) {
    return (
        <select
            {...props}
            className={cn(controlClass, 'h-12 bg-background', className)}
        />
    );
}

/** Isian dengan satuan di ujung kanan, misalnya "gram". */
export function Unit({
    unit,
    children,
}: {
    unit: string;
    children: ReactNode;
}) {
    return (
        <div className="relative [&_input]:pr-16">
            {children}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-muted-foreground"
            >
                {unit}
            </span>
        </div>
    );
}

export function Switch({
    checked,
    label,
    hint,
    onChange,
}: {
    checked: boolean;
    label: string;
    hint?: string;
    onChange: (checked: boolean) => void;
}) {
    return (
        <div className="flex min-h-14 items-center justify-between gap-5 py-1.5">
            <div>
                <p className="font-medium">{label}</p>
                {hint && (
                    <p className="text-[0.9375rem] text-muted-foreground">
                        {hint}
                    </p>
                )}
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={label}
                onClick={() => onChange(!checked)}
                className="flex min-h-11 cursor-pointer items-center gap-2.5"
            >
                <span aria-hidden="true">{checked ? 'Aktif' : 'Mati'}</span>
                <span
                    aria-hidden="true"
                    className={cn(
                        'flex h-7.5 w-13 items-center rounded-full border p-0.75 transition-colors',
                        checked
                            ? 'justify-end border-primary bg-primary'
                            : 'border-input',
                    )}
                >
                    <span
                        className={cn(
                            'size-5.5 rounded-full',
                            checked ? 'bg-background' : 'bg-input',
                        )}
                    />
                </span>
            </button>
        </div>
    );
}

/** Rupiah boleh diketik dengan titik. Yang dikirim hanya angkanya. */
export function digits(text: string): string {
    return text.replace(/\D/g, '');
}
