import { Head } from '@inertiajs/react';

export default function Welcome() {
    return (
        <>
            <Head title="Decant parfum 2, 5, dan 10 ml" />
            <div className="max-w-3xl space-y-6 py-10 md:py-24">
                <h1 className="text-5xl leading-tight text-balance md:text-7xl">
                    Kenali wanginya dulu, baru beli botolnya.
                </h1>
                <p className="max-w-xl text-lg">
                    Decant adalah parfum asli yang dituang ke botol kecil. Toko
                    ini masih disiapkan, jadi belum ada yang bisa dibeli.
                </p>
            </div>
        </>
    );
}
