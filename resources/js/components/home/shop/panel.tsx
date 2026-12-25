import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const SURFACE = {
    krem: 'bg-background',
    rak: 'bg-muted',
    gelap: 'bg-foreground text-[#f4efe6]',
} as const;

/**
 * Bagian beranda setinggi layar. Latarnya tumbuh ke atas sampai penuh saat
 * bagian ini masuk, dan gulir tertarik ke tepinya (lihat ../magnet.ts).
 */
export default function Panel({
    surface = 'krem',
    className,
    children,
    ...props
}: ComponentProps<'section'> & { surface?: keyof typeof SURFACE }) {
    return (
        <section data-latar={surface} className="outline-none" {...props}>
            <div
                className={cn(
                    'latar-isi relative flex min-h-svh flex-col justify-center',
                    SURFACE[surface],
                    className,
                )}
            >
                {children}
            </div>
        </section>
    );
}
