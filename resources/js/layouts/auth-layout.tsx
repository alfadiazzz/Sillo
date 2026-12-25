import { Link } from '@inertiajs/react';
import Logo from '@/components/logo';
import { textLink } from '@/components/shop/ui';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

/** Formulir di kiri dan gambar botol di kanan. Di HP hanya formulirnya. */
export default function AuthLayout({
    title = '',
    description = '',
    children,
}: AuthLayoutProps) {
    return (
        <div className="min-h-svh lg:grid lg:grid-cols-2">
            <div className="px-5 pt-1.5 pb-16 md:px-12 lg:pt-6 xl:px-20">
                <header className="flex min-h-11 items-center justify-between lg:min-h-16">
                    <Link href={home()} aria-label="Sillo, ke beranda">
                        <Logo className="w-20 lg:w-28" />
                    </Link>
                    <Link href={home()} className={textLink}>
                        Kembali ke toko
                    </Link>
                </header>
                <main className="mt-7 max-w-104 max-lg:mx-auto lg:mt-20">
                    <h1 className="text-[2.5rem] leading-[1.05] md:text-[3.5rem]">
                        {title}
                    </h1>
                    <p className="mt-3 mb-7 md:mb-8 md:text-lg">
                        {description}
                    </p>
                    {children}
                </main>
            </div>
            <div className="relative hidden bg-foreground lg:block">
                <img
                    src="/images/halaman/masuk.webp"
                    alt=""
                    className="absolute inset-0 size-full object-cover"
                />
            </div>
        </div>
    );
}
