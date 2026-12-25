import { Link } from '@inertiajs/react';
import { formatMl, formatRupiah } from '@/lib/format';
import type { PerfumeCardData } from '@/lib/shop';
import { perfume as perfumePage } from '@/routes';
import { BottleTile } from './bottle';

function priceText({ soldOut, price }: PerfumeCardData, size?: number) {
    if (soldOut || price === null) {
        return 'Habis';
    }

    return size
        ? `${formatMl(size)} ${formatRupiah(price)}`
        : `Mulai ${formatRupiah(price)}`;
}

/** `size` diisi saat pembeli menyaring ukuran, jadi harganya untuk ukuran itu. */
export default function PerfumeCard({
    perfume,
    size,
}: {
    perfume: PerfumeCardData;
    size?: number;
}) {
    return (
        <article className="group relative">
            <BottleTile
                name={perfume.name}
                brand={perfume.brand}
                color={perfume.color}
                empty={perfume.soldOut}
            />
            <h3 className="mt-3 text-[1.3125rem] leading-tight md:mt-4.5 md:text-[1.75rem]">
                <Link
                    href={perfumePage(perfume.slug)}
                    className="underline-offset-4 group-hover:underline after:absolute after:inset-0"
                >
                    {perfume.name}
                </Link>
            </h3>
            <p className="text-sm md:text-base">{perfume.brand}</p>
            {perfume.tagline && (
                <p className="mt-1.5 text-sm text-muted-foreground md:text-base">
                    {perfume.tagline}
                </p>
            )}
            <p className="mt-2.5 font-medium">{priceText(perfume, size)}</p>
        </article>
    );
}
