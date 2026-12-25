import { Head, Link, router } from '@inertiajs/react';
import PerfumeCard from '@/components/shop/perfume-card';
import { button, pageTitle, textLink } from '@/components/shop/ui';
import type { PerfumeCardData } from '@/lib/shop';
import { catalog } from '@/routes';
import { destroy } from '@/routes/wishlist';

export default function Wishlist({
    perfumes,
}: {
    perfumes: PerfumeCardData[];
}) {
    return (
        <>
            <Head title="Wishlist" />
            {perfumes.length === 0 ? (
                <>
                    <h1 className={pageTitle}>Wishlist masih kosong</h1>
                    <p className="mt-3.5 max-w-120">
                        Tekan "Simpan ke wishlist" di halaman parfum supaya
                        mudah kamu cek lagi.
                    </p>
                    <Link
                        href={catalog()}
                        className={button('dark', 'mt-6 inline-flex')}
                    >
                        Lihat koleksi
                    </Link>
                </>
            ) : (
                <>
                    <h1 className={pageTitle}>Wishlist</h1>
                    <h2 className="sr-only">Parfum yang disimpan</h2>
                    <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:mt-9 md:grid-cols-3 md:gap-x-6 md:gap-y-10">
                        {perfumes.map((perfume) => (
                            <li key={perfume.id}>
                                <PerfumeCard perfume={perfume} />
                                <button
                                    type="button"
                                    aria-label={`Hapus ${perfume.name} dari wishlist`}
                                    onClick={() =>
                                        router.delete(destroy(perfume.id), {
                                            preserveScroll: true,
                                        })
                                    }
                                    className={`mt-1 ${textLink}`}
                                >
                                    Hapus
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </>
    );
}
