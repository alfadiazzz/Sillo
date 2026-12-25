import { Head } from '@inertiajs/react';
import Opening from '@/components/home/opening';
import type { Scent, SizeOption } from '@/components/home/types';

export default function Welcome({
    sizes,
    scents,
}: {
    sizes: SizeOption[];
    scents: Scent[];
}) {
    return (
        <>
            <Head title="Decant parfum 2, 5, dan 10 ml" />
            <Opening sizes={sizes} scents={scents} />
            {/* Sementara. Bagian toko dibangun setelah adegan selesai. */}
            <section
                id="koleksi"
                tabIndex={-1}
                className="mx-auto max-w-7xl scroll-mt-16 px-5 py-24 md:px-12 md:py-32"
            >
                <h2 className="text-4xl md:text-5xl">Koleksi</h2>
                <p className="mt-4 max-w-xl text-lg">
                    Toko ini masih disiapkan, jadi belum ada yang bisa dibeli.
                </p>
            </section>
        </>
    );
}
