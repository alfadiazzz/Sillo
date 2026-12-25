import { Link } from '@inertiajs/react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { DISCLAIMER, LINKS } from '@/components/shop-footer';
import { button } from '@/components/shop/ui';
import logo from '../../../../../docs/brand/svg/sillo-logo-untuk-latar-gelap.svg';
import { createInk } from '../ink';
import { closingProgress } from '../magnet';
import { chooseMode, SceneBoundary, Still } from '../opening';

const ClosingScene = lazy(() => import('../closing-scene'));

/** Milidetik per frame yang dianggap lambat, dan berapa kali sebelum 3D-nya diganti gambar. */
const SLOW_FRAME = 45;
const SLOW_LIMIT = 15;

/**
 * Penutup sekaligus footer beranda. Panggungnya menempel di layar, dan bagian
 * sebelumnya hilang di balik tinta sebelum adegannya terbuka.
 */
export default function Closing() {
    const root = useRef<HTMLElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const curtain = useRef<HTMLCanvasElement>(null);
    const progress = useRef(0);
    const draw = useRef<(() => void) | null>(null);
    const [live, setLive] = useState(false);
    const [visible, setVisible] = useState(false);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const footer = root.current!;
        const scene = stage.current!;
        const canvas = curtain.current!;

        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const ink = createInk(canvas);
        let frame = 0;
        let before = 0;
        let slow = 0;

        const paint = (time: number) => {
            // Hanya frame yang berurutan yang dihitung, bukan jeda antar gulir.
            if (before) {
                slow = Math.max(
                    0,
                    slow + (time - before > SLOW_FRAME ? 1 : -1),
                );
            }

            if (slow > SLOW_LIMIT) {
                setLive(false);
            }

            const target = closingProgress(footer);
            const gap = target - progress.current;
            const now =
                Math.abs(gap) < 0.0008 ? target : progress.current + gap * 0.22;
            progress.current = now;

            if (ink) {
                ink.draw(now);
            } else {
                canvas.style.backgroundColor = 'var(--foreground)';
                canvas.style.opacity = String(
                    1 - Math.min(1, Math.abs(now - 0.5) * 2.4),
                );
            }

            // Adegannya baru ditampilkan saat tinta sudah menutup seluruh layar.
            scene.style.opacity = now > 0.49 ? '1' : '0';
            scene.style.pointerEvents = now > 0.8 ? 'auto' : 'none';
            scene.style.setProperty('--buka', now.toFixed(4));
            setVisible(now > 0.3);
            draw.current?.();
            before = now === target ? 0 : time;
            frame = before ? requestAnimationFrame(paint) : 0;
        };
        const request = () => {
            frame ||= requestAnimationFrame(paint);
        };

        // Kode 3D-nya diambil saat pembeli tinggal satu layar lagi dari penutup.
        const near = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    near.disconnect();
                    setLive(chooseMode() === 'full');
                }
            },
            { rootMargin: '150% 0px' },
        );
        near.observe(footer);
        window.addEventListener('scroll', request, { passive: true });
        window.addEventListener('resize', request);
        request();

        return () => {
            near.disconnect();
            window.removeEventListener('scroll', request);
            window.removeEventListener('resize', request);
            cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <footer
            ref={root}
            id="penutup"
            className="pointer-events-none relative z-10 text-[#f4efe6] motion-safe:-mt-[100svh]"
        >
            <div className="sticky top-0 h-svh min-h-[38rem] overflow-hidden">
                <div
                    ref={stage}
                    onFocus={(event) => {
                        // Tombol Tab bisa mencapai tautan sebelum adegannya terbuka.
                        if (event.target.matches(':focus-visible')) {
                            window.scrollTo({
                                top: document.documentElement.scrollHeight,
                                behavior: 'instant',
                            });
                        }
                    }}
                    className="absolute inset-0 bg-foreground motion-safe:opacity-0 motion-reduce:pointer-events-auto"
                >
                    {live && (
                        <div className="absolute inset-0">
                            <SceneBoundary onFail={() => setLive(false)}>
                                <Suspense fallback={null}>
                                    <ClosingScene
                                        progress={progress}
                                        draw={draw}
                                        visible={visible || !ready}
                                        onReady={() => setReady(true)}
                                    />
                                </Suspense>
                            </SceneBoundary>
                        </div>
                    )}
                    {!(live && ready) && (
                        <Still name="penutup" className="penutup-diam" />
                    )}
                    <div className="absolute inset-0 bg-linear-to-b from-foreground/70 to-transparent to-45%" />
                    <div className="absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-foreground from-40% to-transparent lg:hidden" />

                    <div className="relative mx-auto flex h-full max-w-[100rem] flex-col px-5 pt-20 pb-4 md:px-12 md:pt-32 md:pb-12">
                        <div className="max-w-xs md:max-w-md">
                            <h2 className="text-4xl leading-[1.08] text-balance md:text-6xl">
                                Botol besarnya bisa nanti.
                            </h2>
                            <a
                                href="#koleksi"
                                className={button('gold', 'mt-5 w-fit md:mt-8')}
                            >
                                Pilih parfum
                            </a>
                        </div>
                        <div className="relative mx-auto mt-auto aspect-[212/59] w-full max-w-[140svh] shrink-0 overflow-hidden [@media(max-height:30rem)]:max-w-[90svh]">
                            <img
                                src={logo}
                                alt=""
                                width={243}
                                height={91}
                                className="absolute top-[-27.1%] left-[-7.4%] w-[114.62%] max-w-none"
                            />
                        </div>
                        <div className="mt-4 flex flex-col gap-x-16 lg:absolute lg:top-32 lg:right-12 lg:mt-0 lg:flex-row">
                            <nav aria-label="Bantuan">
                                <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-4 lg:grid-cols-1">
                                    {LINKS.map(({ title, href }) => (
                                        <li key={title}>
                                            <Link
                                                href={href}
                                                className="flex min-h-11 items-center underline-offset-4 hover:underline lg:min-h-9"
                                            >
                                                {title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                            <p className="mt-1 text-sm text-pretty text-[#dcd8cb] lg:mt-1.5 lg:max-w-60">
                                {DISCLAIMER}
                            </p>
                        </div>
                    </div>
                </div>
                <canvas
                    ref={curtain}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 size-full motion-reduce:hidden"
                />
            </div>
            <div className="h-[150svh] motion-reduce:hidden" />
        </footer>
    );
}
