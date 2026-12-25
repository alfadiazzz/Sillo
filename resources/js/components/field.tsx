import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export const controlClass =
    'w-full rounded-md border border-input bg-transparent px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring aria-invalid:border-destructive';

type ControlProps = {
    id: string;
    'aria-invalid'?: true;
    'aria-describedby'?: string;
};

/** Label, petunjuk, dan pesan salah yang terhubung ke isiannya untuk pembaca layar. */
export default function Field({
    id,
    label,
    hint,
    error,
    className,
    children,
}: {
    id: string;
    label: string;
    hint?: string;
    error?: string;
    className?: string;
    children: (props: ControlProps) => ReactNode;
}) {
    const described = [hint && `${id}-petunjuk`, error && `${id}-salah`]
        .filter(Boolean)
        .join(' ');

    return (
        <div className={cn('space-y-2', className)}>
            <Label htmlFor={id} className="text-base">
                {label}
            </Label>
            {children({
                id,
                'aria-invalid': error ? true : undefined,
                'aria-describedby': described || undefined,
            })}
            {hint && (
                <p
                    id={`${id}-petunjuk`}
                    className="text-sm text-muted-foreground"
                >
                    {hint}
                </p>
            )}
            <InputError id={`${id}-salah`} message={error} />
        </div>
    );
}
