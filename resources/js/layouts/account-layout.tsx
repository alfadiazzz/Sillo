import { Link, usePage } from '@inertiajs/react';
import { Check } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { textLink } from '@/components/shop/ui';
import { dashboard, logout } from '@/routes';
import { index as addresses } from '@/routes/addresses';
import { edit as profile } from '@/routes/profile';
import { edit as security } from '@/routes/security';
import { index as wishlist } from '@/routes/wishlist';
import StoreLayout, { SHOP_CONTAINER } from './store-layout';

const TABS = [
    { page: 'dashboard', title: 'Pesanan', href: dashboard() },
    { page: 'akun/wishlist', title: 'Wishlist', href: wishlist() },
    { page: 'akun/alamat', title: 'Alamat', href: addresses() },
    { page: 'settings/profile', title: 'Data akun', href: profile() },
];

const ADMIN_TABS = [
    { page: 'settings/profile', title: 'Data akun', href: profile() },
    { page: 'settings/security', title: 'Dua langkah', href: security() },
];

/** Halaman akun: menu di kiri, atau deretan tab di HP. */
export default function AccountLayout({ children }: PropsWithChildren) {
    const { component, props } = usePage();
    const tabs = props.auth.user.role === 'admin' ? ADMIN_TABS : TABS;
    const leave = (className: string) => (
        <div className={className}>
            <Link href={logout()} as="button" className={textLink}>
                Keluar
            </Link>
        </div>
    );

    return (
        <StoreLayout>
            <div
                className={`${SHOP_CONTAINER} pt-5 pb-18 lg:grid lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-20 lg:pt-10 lg:pb-32 xl:gap-28`}
            >
                <div className="lg:pt-3.5">
                    <nav
                        aria-label="Akun"
                        className="mb-7 flex justify-between gap-3 border-b text-[0.9375rem] lg:mb-0 lg:block lg:border-b-0 lg:text-base"
                    >
                        {tabs.map(({ page, title, href }) => {
                            const current = page === component;

                            return (
                                <Link
                                    key={page}
                                    href={href}
                                    aria-current={current ? 'page' : undefined}
                                    className={`flex min-h-11 items-center justify-between border-b-2 lg:min-h-12 lg:border-t lg:border-b-0 lg:border-t-border ${current ? 'border-b-foreground font-medium' : 'border-b-transparent'}`}
                                >
                                    {title}
                                    {current && (
                                        <Check
                                            aria-hidden="true"
                                            className="hidden size-4.5 lg:block"
                                        />
                                    )}
                                </Link>
                            );
                        })}
                    </nav>
                    {leave('hidden border-t pt-1.5 lg:block')}
                </div>
                <div className="min-w-0">
                    {children}
                    {component === 'settings/profile' &&
                        leave('mt-8 lg:hidden')}
                </div>
            </div>
        </StoreLayout>
    );
}
