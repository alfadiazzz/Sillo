import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { toUrl } from '@/lib/utils';
import type { NavItem } from '@/types';

/** Alamat yang menjadi awal alamat lain, jadi hanya cocok kalau persis sama. */
const EXACT = ['/', '/admin'];

export function NavMain({ title, items }: { title: string; items: NavItem[] }) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <SidebarGroup className="px-2 py-0">
            <SidebarGroupLabel className="mt-4 px-3 text-sm font-normal text-sidebar-foreground/80">
                {title}
            </SidebarGroupLabel>
            <SidebarMenu className="gap-0.5">
                {items.map((item) => {
                    const active = EXACT.includes(toUrl(item.href))
                        ? isCurrentUrl(item.href)
                        : isCurrentOrParentUrl(item.href);

                    return (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                isActive={active}
                                className="h-12 px-3 text-base data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground md:h-10.5"
                            >
                                <Link
                                    href={item.href}
                                    aria-current={active ? 'page' : undefined}
                                >
                                    <span className="flex-1">{item.title}</span>
                                    {!!item.count && <span>{item.count}</span>}
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    );
                })}
            </SidebarMenu>
        </SidebarGroup>
    );
}
