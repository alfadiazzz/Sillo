import { Link, usePage } from '@inertiajs/react';
import { FlaskConical, Store, Tags } from 'lucide-react';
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
    SidebarTrigger,
} from '@/components/ui/sidebar';
import { home } from '@/routes';
import { index as adminHome } from '@/routes/admin';
import { index as perfumes } from '@/routes/admin/perfumes';
import { index as tags } from '@/routes/admin/tags';
import type { BreadcrumbItem, NavItem } from '@/types';

const items: NavItem[] = [
    { title: 'Parfum dan botol', href: perfumes(), icon: FlaskConical },
    { title: 'Tag', href: tags(), icon: Tags },
    { title: 'Lihat toko', href: home(), icon: Store },
];

export default function AdminLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: ReactNode;
}) {
    const { sidebarOpen } = usePage().props;

    return (
        <SidebarProvider defaultOpen={sidebarOpen}>
            <Sidebar>
                <SidebarHeader className="px-4 pt-5 pb-3">
                    <Link href={adminHome()} aria-label="Sillo, halaman admin">
                        <Logo on="dark" className="w-28" />
                    </Link>
                </SidebarHeader>
                <SidebarContent>
                    <NavMain items={items} />
                </SidebarContent>
                <SidebarFooter>
                    <NavUser />
                </SidebarFooter>
            </Sidebar>
            <SidebarInset className="min-w-0">
                <header className="flex min-h-16 items-center gap-3 border-b px-4 md:px-8">
                    <SidebarTrigger className="-ml-2 size-11" />
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </header>
                <div className="w-full max-w-5xl px-5 py-8 md:px-8">
                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
