import { cn } from '@/lib/utils';

const DEFAULT_COLOR = '#c98f34';

type BottleProps = {
    name: string;
    brand: string;
    color: string | null;
    empty: boolean;
    className?: string;
};

/**
 * Cairan di gambar botol sengaja tembus pandang, jadi warna parfum cukup
 * diletakkan di belakangnya. Letaknya dalam persen terhadap gambar.
 */
const VIEWS = {
    kartu: {
        liquid: 'left-[36.5%] top-[43.75%] h-[44.75%] w-[27%]',
        label: 'top-[57%] h-[11.5%] w-[19%]',
        labelWidth: 18,
    },
    lebar: {
        liquid: 'left-[47.1%] top-[44.8%] h-[36.2%] w-[5.8%]',
        label: 'top-[55.5%] h-[9.5%] w-[3.9%]',
        labelWidth: 3.75,
    },
} as const;

/** Nama panjang dipecah dua baris, lalu hurufnya dikecilkan sampai muat. */
function nameLines(name: string): string[] {
    const words = name.split(' ');

    if (name.length <= 14 || words.length === 1) {
        return [name];
    }

    const middle = Math.ceil(words.length / 2);

    return [words.slice(0, middle).join(' '), words.slice(middle).join(' ')];
}

function Label({
    name,
    brand,
    view,
}: {
    name: string;
    brand: string;
    view: keyof typeof VIEWS;
}) {
    const { label, labelWidth } = VIEWS[view];
    const lines = nameLines(name);
    // Lebar rata-rata satu huruf sekitar setengah tinggi hurufnya.
    const fit = (text: string, largest: number) =>
        `${Math.min(labelWidth * largest, labelWidth / (text.length * 0.52))}cqw`;
    const longest = lines.reduce((a, b) => (a.length >= b.length ? a : b));

    return (
        <div
            aria-hidden="true"
            className={cn(
                'absolute left-1/2 flex -translate-x-1/2 flex-col items-center justify-center text-center leading-[1.15] whitespace-nowrap text-foreground/85',
                label,
            )}
        >
            <span
                className="font-display"
                style={{ fontSize: fit(longest, 0.145) }}
            >
                {lines.map((line) => (
                    <span key={line} className="block">
                        {line}
                    </span>
                ))}
            </span>
            <span className="mt-[8%]" style={{ fontSize: fit(brand, 0.082) }}>
                {brand}
            </span>
        </div>
    );
}

function Liquid({
    color,
    className,
}: {
    color: string | null;
    className: string;
}) {
    return (
        <div
            className={cn('absolute', className)}
            style={{ backgroundColor: color ?? DEFAULT_COLOR }}
        />
    );
}

/** Botol decant untuk kartu parfum, perbandingan 4:5. */
export function BottleTile({
    name,
    brand,
    color,
    empty,
    className,
}: BottleProps) {
    return (
        <div
            className={cn(
                '@container relative aspect-[4/5] overflow-hidden rounded-md bg-[#3a4a3d]',
                className,
            )}
        >
            {!empty && <Liquid color={color} className={VIEWS.kartu.liquid} />}
            <img
                src={`/images/botol/${empty ? 'kosong-kartu' : 'kartu'}.webp`}
                alt=""
                width={640}
                height={800}
                loading="lazy"
                className="absolute inset-0 size-full"
            />
            <Label name={name} brand={brand} view="kartu" />
        </div>
    );
}

/**
 * Latar bagian atas halaman parfum. Botolnya tepat di tengah gambar, jadi letak
 * botol diatur dengan menggeser gambar utuhnya lewat className.
 */
export function BottleScene({
    name,
    brand,
    color,
    empty,
    className,
}: BottleProps) {
    const file = empty ? 'kosong-lebar' : 'lebar';

    return (
        <div
            className={cn(
                '@container absolute top-0 aspect-[3600/1170] h-full -translate-x-1/2',
                className,
            )}
        >
            {!empty && <Liquid color={color} className={VIEWS.lebar.liquid} />}
            <img
                src={`/images/botol/${file}-1800.webp`}
                srcSet={`/images/botol/${file}-1800.webp 1800w, /images/botol/${file}-3600.webp 3600w`}
                sizes="(min-width: 1024px) 2400px, 1416px"
                alt={
                    empty
                        ? `Botol decant Sillo berlabel ${name}, kosong`
                        : `Botol decant Sillo berlabel ${name}`
                }
                width={3600}
                height={1170}
                fetchPriority="high"
                className="absolute inset-0 size-full max-w-none"
            />
            <Label name={name} brand={brand} view="lebar" />
        </div>
    );
}
