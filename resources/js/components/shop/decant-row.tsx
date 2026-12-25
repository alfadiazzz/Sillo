import { formatMl, formatRupiah } from '@/lib/format';
import { BottleTile } from './bottle';

/** Baris ringkas satu parfum di checkout, pesanan, dan admin. */
export default function DecantRow({
    name,
    brand,
    color,
    size,
    quantity,
    total,
}: {
    name: string;
    brand: string;
    color: string | null;
    size: number;
    quantity: number;
    total: number;
}) {
    return (
        <li className="flex items-center gap-3.5">
            <BottleTile
                name={name}
                brand={brand}
                color={color}
                empty={false}
                className="w-12 shrink-0"
            />
            <div className="min-w-0 flex-1">
                <p className="font-medium">{name}</p>
                <p className="text-[0.9375rem] text-muted-foreground">
                    {formatMl(size)}, {quantity} decant
                </p>
            </div>
            <p className="whitespace-nowrap">{formatRupiah(total)}</p>
        </li>
    );
}
