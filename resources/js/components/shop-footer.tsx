import { Link } from '@inertiajs/react';
import Logo from '@/components/logo';
import { privacy, returns, shipping } from '@/routes/policy';
import { show as track } from '@/routes/track';

const LINKS = [
    { title: 'Lacak pesanan', href: track() },
    { title: 'Pengiriman', href: shipping() },
    { title: 'Pengembalian', href: returns() },
    { title: 'Privasi', href: privacy() },
];

export default function ShopFooter({
    container = 'mx-auto w-full max-w-7xl px-5 md:px-12',
}: {
    container?: string;
}) {
    return (
        <footer className="bg-foreground text-[#ede6d6]">
            <div
                className={`${container} grid gap-6 py-12 md:grid-cols-2 md:items-end`}
            >
                <div className="space-y-4">
                    <Logo on="dark" className="w-28" />
                    <p>Decant parfum 2, 5, dan 10 ml dari koleksi pribadi.</p>
                </div>
                <div className="max-w-md md:justify-self-end">
                    <nav
                        aria-label="Bantuan"
                        className="mb-3 flex flex-wrap gap-x-6"
                    >
                        {LINKS.map(({ title, href }) => (
                            <Link
                                key={title}
                                href={href}
                                className="flex min-h-11 items-center underline-offset-4 hover:underline"
                            >
                                {title}
                            </Link>
                        ))}
                    </nav>
                    <p className="text-sm text-[#c9c6b9]">
                        Sillo menuang ulang parfum dari botol milik sendiri dan
                        tidak berafiliasi dengan merek yang dijual.
                    </p>
                </div>
            </div>
        </footer>
    );
}
