import { Link } from '@inertiajs/react';
import { button } from '@/components/shop/ui';
import { show as pack } from '@/routes/pack';

export default function SamplePack() {
    return (
        <section className="relative overflow-hidden bg-foreground text-[#f4efe6] max-sm:aspect-[9/16] sm:max-lg:aspect-square lg:h-[min(56rem,56vw)]">
            <picture className="absolute inset-0">
                <source
                    media="(max-width: 639px)"
                    srcSet="/images/beranda/paket-tegak.webp"
                />
                <source
                    media="(max-width: 1023px)"
                    srcSet="/images/beranda/paket-sedang.webp"
                />
                <img
                    src="/images/beranda/paket-lebar.webp"
                    alt="Lima botol decant 2 ml dengan warna cairan berbeda"
                    loading="lazy"
                    className="size-full object-cover"
                />
            </picture>
            <div className="relative mx-auto flex h-full max-w-7xl flex-col px-5 pt-16 md:px-12 md:pt-20 lg:justify-center lg:pt-0">
                <h2 className="max-w-2xl text-4xl leading-tight text-balance md:text-6xl lg:max-w-xl lg:text-5xl xl:text-6xl">
                    Lima wangi,{' '}
                    <span className="whitespace-nowrap">masing-masing</span> 2
                    ml.
                </h2>
                <p className="mt-4 max-w-sm text-lg">
                    Pilih lima parfum berbeda, coba di rumah, lalu tentukan
                    favoritmu.
                </p>
                <Link
                    href={pack()}
                    className={button('gold', 'mt-6 self-start')}
                >
                    Susun paketmu
                </Link>
            </div>
        </section>
    );
}
