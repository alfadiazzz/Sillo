import { Link } from '@inertiajs/react';
import Logo from '@/components/logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthLayout({
    title = '',
    description = '',
    children,
}: AuthLayoutProps) {
    return (
        <main className="flex min-h-svh flex-col items-center px-5 py-10 md:justify-center">
            <div className="w-full max-w-sm space-y-8">
                <Link
                    href={home()}
                    aria-label="Sillo, ke beranda"
                    className="inline-block"
                >
                    <Logo className="w-28" />
                </Link>
                <div className="space-y-2">
                    <h1 className="text-3xl">{title}</h1>
                    <p className="text-muted-foreground">{description}</p>
                </div>
                {children}
            </div>
        </main>
    );
}
