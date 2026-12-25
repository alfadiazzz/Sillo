import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import AccountLinks from '@/components/account-links';
import Logo from '@/components/logo';
import ShopFooter from '@/components/shop-footer';
import { catalog, home } from '@/routes';

/** Beranda memenuhi lebar layar, dan navigasinya menempel di atas adegan. */
export default function HomeLayout({ children }: PropsWithChildren) {
    const [overScene, setOverScene] = useState(true);

    useEffect(() => {
        const scene = document.getElementById('adegan');

        if (!scene) {
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => setOverScene(entry.isIntersecting),
            { rootMargin: '0px 0px -95% 0px' },
        );
        observer.observe(scene);

        return () => observer.disconnect();
    }, []);

    return (
        <div className="flex min-h-svh flex-col">
            <a
                href="#isi"
                className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-2 focus:bg-background focus:p-3"
            >
                Langsung ke isi
            </a>
            <header
                className={`fixed inset-x-0 top-0 z-40 text-[#ede6d6] transition-colors ${overScene ? '' : 'bg-foreground'}`}
            >
                <div className="mx-auto flex w-full max-w-[100rem] items-center justify-between px-5 py-3 md:px-12 md:py-5">
                    <Link href={home()} aria-label="Sillo, ke beranda">
                        <Logo on="dark" className="w-20 md:w-28" />
                    </Link>
                    <nav
                        aria-label="Utama"
                        className="flex items-center gap-3.5 text-[0.9375rem] md:gap-8 md:text-base"
                    >
                        <Link
                            href={catalog()}
                            className="flex min-h-11 items-center underline-offset-4 hover:underline"
                        >
                            Koleksi
                        </Link>
                        <AccountLinks />
                        <a
                            href="#koleksi"
                            className="hidden min-h-11 items-center rounded-md bg-emas px-5 font-medium text-foreground hover:bg-[#d4b170] md:flex"
                        >
                            Pilih parfum
                        </a>
                    </nav>
                </div>
            </header>

            <main id="isi" className="flex-1">
                {children}
            </main>

            <ShopFooter />
        </div>
    );
}
