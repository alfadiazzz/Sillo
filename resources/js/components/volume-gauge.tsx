import { formatMl } from '@/lib/format';

/** Ruang untuk cairan di dalam garis botol, dalam satuan viewBox. */
const TOP = 14;
const HEIGHT = 212;

/** Penunjuk sisa isi botol, memakai bentuk huruf "l" di logo. Volume dalam persepuluh ml. */
export default function VolumeGauge({
    remaining,
    initial,
    className = '',
    captionClassName,
}: {
    remaining: number;
    initial: number;
    className?: string;
    captionClassName?: string;
}) {
    const share = initial > 0 ? Math.min(1, remaining / initial) : 0;
    // Ujung cairan membulat, jadi tingginya tidak boleh kurang dari lebarnya.
    const height = share > 0 ? Math.max(36, HEIGHT * share) : 0;

    return (
        <figure className={className}>
            <svg
                viewBox="0 0 64 240"
                aria-hidden="true"
                className="h-full w-auto"
            >
                <rect
                    x="2"
                    y="2"
                    width="60"
                    height="236"
                    rx="30"
                    className="fill-none stroke-current"
                    strokeWidth="2.5"
                />
                <rect
                    x="14"
                    y={TOP + HEIGHT - height}
                    width="36"
                    height={height}
                    rx="18"
                    className="fill-emas-tua"
                />
            </svg>
            <figcaption className={captionClassName}>
                Sisa sekitar {formatMl(Math.round(remaining / 10) * 10)} dari{' '}
                {formatMl(initial)}
            </figcaption>
        </figure>
    );
}
