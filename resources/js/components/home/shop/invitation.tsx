import { Link, usePage } from '@inertiajs/react';
import { button, textLink } from '@/components/shop/ui';
import { cn } from '@/lib/utils';
import { show as waitlist } from '@/routes/waitlist';
import Panel from './panel';

/**
 * Ajakan terakhir. Panelnya diam di layar sepanjang pengganjal di bawahnya,
 * dan memudar saat adegan penutup di belakangnya terbuka (lihat closing.tsx).
 */
export default function Invitation() {
    const { waitlistOpen } = usePage().props;

    return (
        <>
            <Panel surface="gelap" sticky contentId="ajakan">
                <div className="mx-auto w-full max-w-7xl px-5 py-24 md:px-12">
                    <h2 className="max-w-4xl text-5xl leading-[1.05] text-balance md:text-8xl">
                        Botol besarnya bisa nanti.
                    </h2>
                    <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
                        <a
                            href="#koleksi"
                            className={button(
                                'gold',
                                'pointer-events-auto w-fit',
                            )}
                        >
                            Pilih parfum
                        </a>
                        {waitlistOpen && (
                            <Link
                                href={waitlist()}
                                className={cn(textLink, 'pointer-events-auto')}
                            >
                                Kabari aku saat Sillo buka
                            </Link>
                        )}
                    </div>
                </div>
            </Panel>
            <div className="h-[200svh] motion-reduce:hidden" />
        </>
    );
}
