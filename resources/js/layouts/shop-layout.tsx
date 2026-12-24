import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import AccountLinks from '@/components/account-links';
import Logo from '@/components/logo';
import ShopFooter from '@/components/shop-footer';
import { home } from '@/routes';

export default function ShopLayout({ children }: PropsWithChildren) {
    return (
        <div className="flex min-h-svh flex-col">
            <a
                href="#isi"
                className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:bg-background focus:p-3"
            >
                Langsung ke isi
            </a>
            <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4 md:px-12 md:py-6">
                <Link href={home()} aria-label="Sillo, ke beranda">
                    <Logo className="w-24 md:w-32" />
                </Link>
                <nav
                    aria-label="Akun"
                    className="flex items-center gap-5 md:gap-8"
                >
                    <AccountLinks />
                </nav>
            </header>

            <main
                id="isi"
                className="mx-auto w-full max-w-7xl flex-1 px-5 pt-6 pb-20 md:px-12"
            >
                {children}
            </main>

            <ShopFooter />
        </div>
    );
}
