import { Head, Link, usePage } from '@inertiajs/react';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { catalog, home } from '@/routes';
import { show as waitlist } from '@/routes/waitlist';

const MESSAGES: Record<number, { title: string; text: string }> = {
    404: {
        title: 'Halaman ini tidak ada',
        text: 'Tautannya mungkin salah ketik, atau parfumnya sudah tidak ditampilkan.',
    },
    423: {
        title: 'Bagian ini belum dibuka',
        text: 'Akun dan pemesanan baru bisa dipakai setelah Sillo dibuka. Koleksinya sudah bisa kamu lihat.',
    },
    503: {
        title: 'Toko sedang diperbarui',
        text: 'Coba buka lagi beberapa menit lagi.',
    },
};

const FAILURE = {
    title: 'Halaman ini gagal dibuka',
    text: 'Kesalahannya ada di Sillo, bukan di perangkatmu. Coba lagi sebentar lagi.',
};

export default function ErrorPage({ status }: { status: number }) {
    const { title, text } = MESSAGES[status] ?? FAILURE;
    const { waitlistOpen } = usePage().props;

    return (
        <div className={`${SHOP_CONTAINER} pt-12 pb-32 md:pt-20 md:pb-44`}>
            <Head title={title} />
            <h1 className="text-[2.75rem] leading-[1.05] text-balance md:text-[4rem]">
                {title}
            </h1>
            <p className="mt-4 max-w-lg text-lg md:text-xl">{text}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link
                    href={catalog()}
                    className="flex min-h-12 items-center rounded-md bg-primary px-5.5 font-medium text-primary-foreground hover:bg-[#26332e]"
                >
                    Lihat koleksi
                </Link>
                {status === 423 && waitlistOpen && (
                    <Link
                        href={waitlist()}
                        className="flex min-h-12 items-center font-medium underline underline-offset-4 hover:decoration-2"
                    >
                        Kabari aku saat buka
                    </Link>
                )}
                <Link
                    href={home()}
                    className="flex min-h-12 items-center font-medium underline underline-offset-4 hover:decoration-2"
                >
                    Ke beranda
                </Link>
            </div>
        </div>
    );
}
