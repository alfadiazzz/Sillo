import { button } from '@/components/shop/ui';
import Panel from './panel';

/**
 * Ajakan terakhir. Panelnya diam di layar sepanjang pengganjal di bawahnya,
 * dan memudar saat adegan penutup di belakangnya terbuka (lihat closing.tsx).
 */
export default function Invitation() {
    return (
        <>
            <Panel surface="gelap" sticky contentId="ajakan">
                <div className="mx-auto w-full max-w-7xl px-5 py-24 md:px-12">
                    <h2 className="max-w-4xl text-5xl leading-[1.05] text-balance md:text-8xl">
                        Botol besarnya bisa nanti.
                    </h2>
                    <a
                        href="#koleksi"
                        className={button(
                            'gold',
                            'pointer-events-auto mt-10 w-fit',
                        )}
                    >
                        Pilih parfum
                    </a>
                </div>
            </Panel>
            <div className="h-[200svh] motion-reduce:hidden" />
        </>
    );
}
