import { Link, usePage } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import Logo from '@/components/logo';
import { dashboard, home, login, logout } from '@/routes';
import { index as admin } from '@/routes/admin';

const linkClass =
    'flex min-h-11 items-center hover:underline underline-offset-4';

export default function ShopLayout({ children }: PropsWithChildren) {
    const { auth } = usePage().props;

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
                    {auth.user ? (
                        <>
                            <Link
                                href={
                                    auth.user.role === 'admin'
                                        ? admin()
                                        : dashboard()
                                }
                                className={linkClass}
                            >
                                {auth.user.role === 'admin' ? 'Admin' : 'Akun'}
                            </Link>
                            <Link
                                href={logout()}
                                as="button"
                                className={`cursor-pointer ${linkClass}`}
                            >
                                Keluar
                            </Link>
                        </>
                    ) : (
                        <Link href={login()} className={linkClass}>
                            Masuk
                        </Link>
                    )}
                </nav>
            </header>

            <main
                id="isi"
                className="mx-auto w-full max-w-7xl flex-1 px-5 pt-6 pb-20 md:px-12"
            >
                {children}
            </main>

            <footer className="bg-foreground text-[#ede6d6]">
                <div className="mx-auto grid w-full max-w-7xl gap-6 px-5 py-12 md:grid-cols-2 md:px-12">
                    <div className="space-y-4">
                        <Logo on="dark" className="w-28" />
                        <p>
                            Decant parfum 2, 5, dan 10 ml dari koleksi pribadi.
                        </p>
                    </div>
                    <p className="max-w-md text-sm text-[#c9c6b9] md:justify-self-end">
                        Sillo menuang ulang parfum dari botol milik sendiri dan
                        tidak berafiliasi dengan merek yang dijual.
                    </p>
                </div>
            </footer>
        </div>
    );
}
