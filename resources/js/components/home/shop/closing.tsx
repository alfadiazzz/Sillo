import { Link } from '@inertiajs/react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { DISCLAIMER, LINKS } from '@/components/shop-footer';
import { closingWordUrl } from '../brand';
import { createInk } from '../ink';
import { closingProgress } from '../magnet';
import { chooseMode, SceneBoundary, Still } from '../opening';

const ClosingScene = lazy(() => import('../closing-scene'));

/** Milidetik per frame yang dianggap lambat, dan berapa kali sebelum 3D-nya diganti gambar. */
const SLOW_FRAME = 45;
const SLOW_LIMIT = 15;

/**
 * Penutup sekaligus footer beranda. Panggungnya menempel di layar di belakang
 * ajakan (invitation.tsx), lalu terbuka saat tintanya larut.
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
        const invitation = document.getElementById('ajakan')!;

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
                    1 - Math.min(1, Math.max(0, now - 0.25) * 2),
                );
            }

            // Ajakannya menumpang di atas tinta, dan baru memudar saat adegannya mulai terbuka.
            const text = Math.min(1, Math.max(0, (0.58 - now) / 0.18));
            invitation.style.backgroundColor = now > 0 ? 'transparent' : '';
            invitation.style.opacity = String(text);
            invitation.style.visibility = text > 0 ? '' : 'hidden';
            scene.style.opacity = now > 0 ? '1' : '0';
            scene.style.pointerEvents = now > 0.8 ? 'auto' : 'none';
            scene.style.setProperty('--buka', now.toFixed(4));
            setVisible(now > 0.1);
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
            className="pointer-events-none relative z-10 overflow-clip text-[#f4efe6] motion-safe:-mt-[calc(100lvh+200svh)]"
        >
            <div className="sticky top-0 h-svh min-h-[38rem]">
                {/* Setinggi layar saat bilah browser mengecil. Teksnya tetap di bagian yang selalu terlihat. */}
                <div className="absolute inset-x-0 top-0 h-lvh min-h-full overflow-hidden">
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
                        <div className="absolute inset-x-0 top-0 h-svh min-h-[38rem] lg:hidden">
                            <div className="absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-foreground from-40% to-transparent" />
                            <div className="absolute inset-x-0 top-full h-lvh bg-foreground" />
                        </div>

                        <div className="relative mx-auto flex h-svh min-h-[38rem] max-w-[100rem] flex-col px-5 pt-16 pb-4 md:px-12 md:pt-32 md:pb-12">
                            <div className="max-w-80">
                                <h2 className="text-lg leading-[1.15] text-pretty md:text-2xl [@media(max-height:30rem)]:text-base">
                                    Ada wangi yang mengingatkan kita pada rumah,
                                    hujan, atau seseorang. Semoga kamu menemukan
                                    wangimu.
                                </h2>
                            </div>
                            <img
                                src={closingWordUrl}
                                alt=""
                                width={1344}
                                height={351}
                                className="mx-auto mt-auto h-auto w-full max-w-[150svh] shrink-0 [@media(max-height:30rem)]:max-w-[90svh]"
                            />
                            <div className="mt-4 flex flex-col gap-x-16 lg:absolute lg:top-32 lg:right-12 lg:mt-0 lg:flex-row-reverse">
                                <nav aria-label="Bantuan">
                                    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-4 lg:grid-cols-1">
                                        {LINKS.map(({ title, href }) => (
                                            <li key={title}>
                                                <Link
                                                    href={href}
                                                    className="flex min-h-11 items-center underline-offset-4 hover:underline lg:min-h-9 lg:justify-end"
                                                >
                                                    {title}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </nav>
                                <p className="mt-1 text-sm text-pretty text-[#dcd8cb] lg:mt-1.5 lg:max-w-60 lg:text-right">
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
            </div>
            <div className="h-[calc(100lvh+100svh)] motion-reduce:hidden" />
        </footer>
    );
}
