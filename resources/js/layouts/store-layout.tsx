import { Link, usePage } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import AccountLinks from '@/components/account-links';
import Logo from '@/components/logo';
import ShopFooter from '@/components/shop-footer';
import { catalog, home } from '@/routes';

/** Lebar isi halaman toko, dipakai juga oleh header dan footer supaya sejajar. */
export const SHOP_CONTAINER =
    'mx-auto w-full max-w-[90rem] px-5 md:px-12 xl:px-20';

/** Kerangka halaman toko selebar layar. Di halaman parfum, headernya menempel di atas gambar gelap. */
export default function StoreLayout({ children }: PropsWithChildren) {
    const { component } = usePage();
    const dark = component === 'parfum';

    return (
        <div className="relative flex min-h-svh flex-col">
            <a
                href="#isi"
                className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:bg-background focus:p-3"
            >
                Langsung ke isi
            </a>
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
                    <Link href={home()} aria-label="Sillo, ke beranda">
                        <Logo
                            on={dark ? 'dark' : 'light'}
                            className="w-20 md:w-28"
                        />
                    </Link>
                    <nav
                        aria-label="Utama"
                        className="flex items-center gap-4.5 md:gap-8"
                    >
                        <Link
                            href={catalog()}
                            aria-current={
                                component === 'koleksi' ? 'page' : undefined
                            }
                            className="flex min-h-11 items-center underline-offset-4 hover:underline aria-[current=page]:font-medium"
                        >
                            Koleksi
                        </Link>
                        <AccountLinks />
                    </nav>
                </div>
            </header>

            <main id="isi" className="flex-1">
                {children}
            </main>

            <ShopFooter container={SHOP_CONTAINER} />
        </div>
    );
}
