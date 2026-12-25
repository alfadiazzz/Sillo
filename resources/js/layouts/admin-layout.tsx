import { Link, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import Logo from '@/components/logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarInset,
    SidebarProvider,
    useSidebar,
} from '@/components/ui/sidebar';
import { home } from '@/routes';
import { index as adminHome, labels } from '@/routes/admin';
import { index as bundles } from '@/routes/admin/bundles';
import { index as orders } from '@/routes/admin/orders';
import { index as perfumes } from '@/routes/admin/perfumes';
import { index as pours } from '@/routes/admin/pours';
import { index as reports } from '@/routes/admin/reports';
import { index as reviews } from '@/routes/admin/reviews';
import { edit as settings } from '@/routes/admin/settings';
import { index as tags } from '@/routes/admin/tags';
import { index as vouchers } from '@/routes/admin/vouchers';
import type { BreadcrumbItem } from '@/types';

export default function AdminLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: ReactNode;
}) {
    const { adminCounts } = usePage().props;

    return (
        <SidebarProvider>
            <Sidebar className="print:hidden">
                <SidebarHeader className="px-5 pt-6 pb-0">
                    <Link href={adminHome()} aria-label="Sillo, halaman admin">
                        <Logo on="dark" className="w-26" />
                    </Link>
                </SidebarHeader>
                <SidebarContent>
                    <nav aria-label="Admin">
                        <NavMain
                            title="Harian"
                            items={[
                                { title: 'Hari ini', href: adminHome() },
                                {
                                    title: 'Pesanan',
                                    href: orders(),
                                    count: adminCounts?.orders,
                                },
                                {
                                    title: 'Daftar tuang',
                                    href: pours(),
                                    count: adminCounts?.pours,
                                },
                                { title: 'Label', href: labels() },
                            ]}
                        />
                        <NavMain
                            title="Toko"
                            items={[
                                { title: 'Parfum dan botol', href: perfumes() },
                                { title: 'Tag', href: tags() },
                                { title: 'Paket coba', href: bundles() },
                                { title: 'Voucher', href: vouchers() },
                                {
                                    title: 'Ulasan',
                                    href: reviews(),
                                    count: adminCounts?.reviews,
                                },
                            ]}
                        />
                        <NavMain
                            title="Usaha"
                            items={[
                                { title: 'Laporan', href: reports() },
                                { title: 'Pengaturan', href: settings() },
                            ]}
                        />
                    </nav>
                </SidebarContent>
                <SidebarFooter>
                    <Link
                        href={home()}
                        className="flex min-h-11 items-center px-3"
                    >
                        Lihat toko
                    </Link>
                    <NavUser />
                </SidebarFooter>
            </Sidebar>
            <SidebarInset className="min-w-0">
                <MobileHeader />
                <div className="w-full max-w-[74.5rem] px-5 pt-7 pb-16 md:px-10 md:pt-12 md:pb-22 lg:px-16 print:p-0">
                    {breadcrumbs.length > 1 && (
                        <div className="mb-3 print:hidden">
                            <Breadcrumbs breadcrumbs={breadcrumbs} />
                        </div>
                    )}
                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}

function MobileHeader() {
    const { url } = usePage();
    const { setOpenMobile } = useSidebar();

    // Menu menutupi seluruh halaman di HP, jadi ditutup setelah pindah halaman.
    useEffect(() => setOpenMobile(false), [url, setOpenMobile]);

    return (
        <header className="flex items-center justify-between bg-sidebar px-5 py-3 text-sidebar-foreground md:hidden print:hidden">
            <Link href={adminHome()} aria-label="Sillo, halaman admin">
                <Logo on="dark" className="w-20" />
            </Link>
            <button
                type="button"
                onClick={() => setOpenMobile(true)}
                className="min-h-11 cursor-pointer px-2 font-medium"
            >
                Menu
            </button>
        </header>
    );
}
