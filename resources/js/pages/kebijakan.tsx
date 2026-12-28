import { Link } from '@inertiajs/react';
import { Check } from 'lucide-react';
import Seo from '@/components/seo';
import { inlineLink, pageTitle } from '@/components/shop/ui';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { privacy, returns, shipping } from '@/routes/policy';

type Page = 'pengiriman' | 'pengembalian' | 'privasi';

const PAGES: Record<
    Page,
    {
        title: string;
        href: ReturnType<typeof shipping>;
        description: string;
        sections: [title: string, text: string][];
    }
> = {
    pengiriman: {
        title: 'Pengiriman',
        href: shipping(),
        description:
            'Kurir, ongkir, dan wilayah pengiriman decant parfum dari Sillo.',
        sections: [
            [
                'Kurir',
                'Hanya kurir yang sudah memastikan mau membawa parfum yang bisa dipilih. Parfum termasuk cairan yang mudah terbakar, jadi tidak semua layanan menerimanya.',
            ],
            [
                'Ongkir',
                'Dihitung otomatis dari berat paket dan alamatmu, dan selalu tampil sebelum kamu membayar.',
            ],
            [
                'Wilayah',
                'Kami belum mengirim ke luar negeri. Beberapa provinsi bisa ditutup kalau belum ada kurir yang menerima parfum.',
            ],
        ],
    },
    pengembalian: {
        title: 'Pengembalian',
        href: returns(),
        description:
            'Syarat dan cara mengembalikan decant parfum yang bermasalah ke Sillo.',
        sections: [
            [
                'Kapan bisa dikembalikan',
                'Paling lambat 7 hari setelah paket diterima, dengan video saat paket dibuka.',
            ],
            [
                'Isi videonya',
                'Rekam tanpa jeda sejak paket masih tersegel sampai decantnya terlihat jelas.',
            ],
            [
                'Caranya',
                'Buka halaman pesananmu, tekan "Ada masalah", lalu kirim videonya. Kami balas lewat email.',
            ],
            [
                'Uang kembali',
                'Setelah disetujui, uang dikembalikan lewat Midtrans ke cara bayar yang kamu pakai.',
            ],
        ],
    },
    privasi: {
        title: 'Privasi',
        href: privacy(),
        description: 'Data yang disimpan Sillo dan siapa yang menerimanya.',
        sections: [
            [
                'Yang kami simpan',
                'Nama, email, nomor HP, dan alamat, untuk mengirim pesananmu dan mengabarimu.',
            ],
            [
                'Yang menerima datamu',
                'Kurir menerima nama, alamat, dan nomor HP. Midtrans memproses pembayaranmu. Lima angka terakhir nomor HP dipakai untuk melacak resi.',
            ],
            [
                'Yang tidak kami lakukan',
                'Kami tidak menyimpan nomor kartu atau rekeningmu, dan tidak menjual datamu.',
            ],
            [
                'Menghapus data',
                'Hapus akunmu dari halaman Data akun. Catatan pesanan tetap disimpan untuk pembukuan.',
            ],
        ],
    },
};

export default function Policy({
    page,
    shippingTime,
    waitlistContact,
}: {
    page: Page;
    shippingTime: string;
    /** Hanya terisi di halaman Privasi selama daftar tunggu dibuka. */
    waitlistContact: string | null;
}) {
    const { title, description, sections } = PAGES[page];
    const shown =
        page === 'pengiriman' && shippingTime
            ? [['Kapan dikirim', shippingTime], ...sections]
            : sections;

    return (
        <div
            className={`${SHOP_CONTAINER} pt-5 pb-18 lg:grid lg:grid-cols-[12.5rem_minmax(0,45rem)] lg:gap-20 lg:pt-10 lg:pb-32 xl:gap-28`}
        >
            <Seo title={title} description={description} />
            <nav
                aria-label="Kebijakan"
                className="mb-7 flex gap-5 border-b text-[0.9375rem] lg:mb-0 lg:block lg:border-b-0 lg:pt-3.5 lg:text-base"
            >
                {Object.entries(PAGES).map(([key, item]) => (
                    <Link
                        key={key}
                        href={item.href}
                        aria-current={key === page ? 'page' : undefined}
                        className={`flex min-h-11 items-center justify-between border-b-2 lg:min-h-12 lg:border-t lg:border-b-0 lg:border-t-border ${key === page ? 'border-b-foreground font-medium' : 'border-b-transparent'}`}
                    >
                        {item.title}
                        {key === page && (
                            <Check
                                aria-hidden="true"
                                className="hidden size-4.5 lg:block"
                            />
                        )}
                    </Link>
                ))}
            </nav>
            <div>
                <h1 className={pageTitle}>{title}</h1>
                {shown.map(([heading, text]) => (
                    <section key={heading} className="mt-7 md:mt-9">
                        <h2 className="text-[1.625rem] leading-tight">
                            {heading}
                        </h2>
                        <p className="mt-2 whitespace-pre-line md:text-lg">
                            {text}
                        </p>
                    </section>
                ))}
                {waitlistContact && (
                    <section className="mt-7 md:mt-9">
                        <h2 className="text-[1.625rem] leading-tight">
                            Daftar tunggu
                        </h2>
                        <p className="mt-2 md:text-lg">
                            Kalau kamu minta dikabari, kami menyimpan emailmu
                            dan waktu kamu menyetujuinya di Supabase, di server
                            Singapura. Emailnya hanya dipakai untuk satu kabar
                            saat Sillo dibuka, lalu dihapus paling lambat 30
                            hari sesudahnya. Mau dihapus lebih cepat? Tulis ke{' '}
                            <a
                                href={`mailto:${waitlistContact}`}
                                className={inlineLink}
                            >
                                {waitlistContact}
                            </a>
                            .
                        </p>
                    </section>
                )}
            </div>
        </div>
    );
}
