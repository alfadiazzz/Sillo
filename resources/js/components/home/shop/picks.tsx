import { formatRupiah } from '@/lib/format';
import type { Pick } from '../types';

const list = new Intl.ListFormat('id-ID', { type: 'conjunction' });

function Photo({ image }: { image: Pick['image'] }) {
    if (!image || image.sources.length === 0) {
        return (
            <div className="flex aspect-[4/5] items-end rounded-md bg-background p-3 text-sm text-muted-foreground md:p-5">
                Foto botol belum ada
            </div>
        );
    }

    return (
        <img
            src={image.sources[0].url}
            srcSet={image.sources
                .map(({ url, width }) => `${url} ${width}w`)
                .join(', ')}
            sizes="(min-width: 768px) 30vw, 40vw"
            alt={image.alt}
            loading="lazy"
            className="aspect-[4/5] w-full rounded-md object-cover"
        />
    );
}

export default function Picks({ picks }: { picks: Pick[] }) {
    return (
        <section
            id="koleksi"
            tabIndex={-1}
            className="scroll-mt-16 bg-muted outline-none"
        >
            <div className="mx-auto max-w-7xl px-5 py-20 md:px-12 md:py-32">
                <h2 className="text-4xl leading-tight md:text-6xl">
                    Yang sedang ada di rak
                </h2>
                {picks.length === 0 ? (
                    <p className="mt-6 max-w-xl text-lg">
                        Koleksinya masih disiapkan, jadi belum ada yang bisa
                        dibeli.
                    </p>
                ) : (
                    <ul className="mt-10 grid gap-x-8 gap-y-8 md:mt-16 md:grid-cols-3 md:gap-y-16">
                        {picks.map((perfume) => (
                            <li
                                key={perfume.id}
                                className="grid grid-cols-[2fr_3fr] items-center gap-5 md:block"
                            >
                                <Photo image={perfume.image} />
                                <div className="md:mt-5">
                                    <h3 className="text-2xl leading-snug md:text-3xl">
                                        {perfume.name}
                                    </h3>
                                    <p>{perfume.brand}</p>
                                    {perfume.tagline && (
                                        <p className="mt-2 text-muted-foreground">
                                            {perfume.tagline}
                                        </p>
                                    )}
                                    <p className="mt-3 font-medium">
                                        Mulai {formatRupiah(perfume.price)}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {list.format(
                                            perfume.sizes.map((size) =>
                                                String(size / 10),
                                            ),
                                        )}{' '}
                                        ml
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
