import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { PARTS } from './parts';
import type { PartId } from './parts';

const Scene = lazy(() => import('./scene'));

type Mode = 'still' | 'lite' | 'full';

function chooseMode(): Mode {
    const connection = (
        navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;

    if (
        matchMedia('(prefers-reduced-motion: reduce)').matches ||
        connection?.saveData
    ) {
        return 'still';
    }

    const context = document.createElement('canvas').getContext('webgl2');

    if (!context) {
        return 'still';
    }

    context.getExtension('WEBGL_lose_context')?.loseContext();

    return matchMedia('(pointer: coarse), (max-width: 767px)').matches
        ? 'lite'
        : 'full';
}

/** Kalau adegan gagal dimuat, gambar diam dan teksnya tetap ada. */
class SceneBoundary extends Component<
    PropsWithChildren<{ onFail: () => void }>,
    { failed: boolean }
> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch() {
        this.props.onFail();
    }

    render() {
        return this.state.failed ? null : this.props.children;
    }
}

export default function Opening() {
    const section = useRef<HTMLElement>(null);
    const intro = useRef<HTMLDivElement>(null);
    const names = useRef<Partial<Record<PartId, HTMLElement | null>>>({});
    const [mode, setMode] = useState<Mode>('still');
    const [ready, setReady] = useState(false);

    useEffect(() => {
        // Kode 3D baru diambil setelah headline dan tombol sempat tergambar.
        let timer = 0;
        const frame = requestAnimationFrame(() => {
            timer = window.setTimeout(() => setMode(chooseMode()), 0);
        });

        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(timer);
        };
    }, []);

    const moving = mode !== 'still';

    return (
        <section
            ref={section}
            id="adegan"
            aria-label="Botol Sillo"
            className={`relative bg-foreground text-[#f4efe6] ${moving ? 'h-[300svh]' : ''}`}
        >
            <div className="sticky top-0 h-svh overflow-hidden">
                {moving && (
                    <div className="absolute inset-0">
                        <SceneBoundary onFail={() => setMode('still')}>
                            <Suspense fallback={null}>
                                <Scene
                                    section={section}
                                    intro={intro}
                                    names={names}
                                    lite={mode === 'lite'}
                                    onReady={() => setReady(true)}
                                />
                            </Suspense>
                        </SceneBoundary>
                    </div>
                )}
                <picture
                    className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${ready && moving ? 'opacity-0' : ''}`}
                >
                    <source
                        media="(max-aspect-ratio: 1/1)"
                        srcSet="/images/beranda/pembuka-tegak.webp"
                    />
                    <img
                        src="/images/beranda/pembuka-lebar.webp"
                        alt=""
                        fetchPriority="high"
                        className="size-full object-cover"
                    />
                </picture>

                <div
                    ref={intro}
                    className="absolute inset-x-0 bottom-0 px-5 pb-[max(2rem,7svh)] md:px-12 md:pb-[9svh] lg:px-20"
                >
                    <h1 className="text-[2.5rem] leading-[1.05] text-balance md:text-[min(4.5rem,8.5svh)]">
                        Kenali wanginya dulu.
                    </h1>
                    <p className="mt-3 text-lg md:mt-4 md:text-xl">
                        Decant 2, 5, dan 10 ml dari botol asli.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                        <a
                            href="#koleksi"
                            className="flex min-h-12 items-center rounded-md bg-emas px-6 font-medium text-foreground hover:bg-[#d4b170]"
                        >
                            Pilih parfum
                        </a>
                        <a
                            href="#koleksi"
                            className="flex min-h-12 items-center underline underline-offset-4"
                        >
                            Lewati ke koleksi
                        </a>
                    </div>
                </div>

                {moving && (
                    <ul aria-label="Bagian botol">
                        {PARTS.map(({ id, name }) => (
                            <li
                                key={id}
                                ref={(element) => {
                                    names.current[id] = element;
                                }}
                                className="invisible absolute top-0 left-0 text-base md:text-xl"
                            >
                                {id === 'label' ? (
                                    <span className="absolute top-2 -translate-x-1/2">
                                        {name}
                                    </span>
                                ) : (
                                    <span className="absolute flex -translate-y-1/2 items-center gap-3">
                                        <span className="h-px w-8 bg-current md:w-20" />
                                        {name}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
