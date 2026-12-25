import { button } from '@/components/shop/ui';
import Panel from './panel';

/**
 * Ajakan terakhir. Panelnya diam di layar sepanjang pengganjal di bawahnya,
 * sampai larut oleh tinta adegan penutup (lihat closing.tsx).
 */
export default function Invitation() {
    return (
        <>
            <Panel surface="gelap" sticky>
                <div className="mx-auto w-full max-w-7xl px-5 py-24 md:px-12">
                    <h2 className="max-w-4xl text-5xl leading-[1.05] text-balance md:text-8xl">
                        Botol besarnya bisa nanti.
                    </h2>
                    <a
                        href="#koleksi"
                        className={button('gold', 'mt-10 w-fit')}
                    >
                        Pilih parfum
                    </a>
                </div>
            </Panel>
            <div className="h-[150svh] motion-reduce:hidden" />
        </>
    );
}
