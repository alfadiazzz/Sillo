import { Link, usePage } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import AccountLinks from '@/components/account-links';
import Logo from '@/components/logo';
import { textLink } from '@/components/shop/ui';
import ShopFooter from '@/components/shop-footer';
import { catalog, home } from '@/routes';
import { show as cart } from '@/routes/cart';
import { show as waitlist } from '@/routes/waitlist';

/** Lebar isi halaman toko, dipakai juga oleh header dan footer supaya sejajar. */
export const SHOP_CONTAINER =
    'mx-auto w-full max-w-[90rem] px-5 md:px-12 xl:px-20';

/** Halaman yang bagian atasnya gambar gelap, jadi headernya menempel di atas gambar. */
const DARK = ['parfum', 'paket-coba'];

export default function StoreLayout({ children }: PropsWithChildren) {
    const {
        component,
        props: { salesClosed, showcase, waitlistOpen },
    } = usePage();
    const dark = DARK.includes(component);
    const checkout = component === 'checkout';

    return (
        <div className="flex min-h-svh flex-col">
            <a
                href="#isi"
                className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:bg-background focus:p-3"
            >
                Langsung ke isi
            </a>
            {salesClosed && (
                <div className="bg-foreground text-[#ede6d6]">
                    <p className={`${SHOP_CONTAINER} py-3`}>
                        <strong className="font-medium">
                            {showcase
                                ? 'Sillo belum dibuka.'
                                : 'Penjualan sedang ditutup.'}
                        </strong>{' '}
                        {showcase
                            ? 'Kamu bisa melihat koleksinya, tetapi belum bisa memesan.'
                            : 'Pesanan yang sudah dibayar tetap kami kirim.'}
                        {waitlistOpen && component !== 'kabari' && (
                            <>
                                {' '}
                                <Link
                                    href={waitlist()}
                                    className="-my-2.5 inline-block py-2.5 font-medium underline underline-offset-4 hover:decoration-2"
                                >
                                    Kabari aku saat buka
                                </Link>
                            </>
                        )}
                    </p>
                </div>
            )}
            <div className="relative flex flex-1 flex-col">
                <header
                    className={
                        dark
                            ? 'absolute inset-x-0 top-0 z-10 text-[#ede6d6]'
                            : undefined
                    }
                >
                    <div
                        className={`${SHOP_CONTAINER} flex items-center justify-between py-1.5 md:py-5`}
                    >
                        {/* Berkas logo punya ruang kosong di kiri, jadi digeser supaya hurufnya sejajar dengan isi. */}
                        <Link
                            href={home()}
                            aria-label="Sillo, ke beranda"
                            className="-ml-1.25 md:-ml-1.75"
                        >
                            <Logo
                                on={dark ? 'dark' : 'light'}
                                className="w-20 md:w-28"
                            />
                        </Link>
                        {checkout ? (
                            <Link href={cart()} className={textLink}>
                                Kembali ke keranjang
                            </Link>
                        ) : (
                            <nav
                                aria-label="Utama"
                                className="flex items-center gap-3.5 text-[0.9375rem] md:gap-8 md:text-base"
                            >
                                <Link
                                    href={catalog()}
                                    aria-current={
                                        component === 'koleksi'
                                            ? 'page'
                                            : undefined
                                    }
                                    className="flex min-h-11 items-center underline-offset-4 hover:underline aria-[current=page]:font-medium"
                                >
                                    Koleksi
                                </Link>
                                <AccountLinks />
                            </nav>
                        )}
                    </div>
                </header>

                <main id="isi" className="flex-1">
                    {children}
                </main>
            </div>

            {!checkout && <ShopFooter container={SHOP_CONTAINER} />}
        </div>
    );
}
