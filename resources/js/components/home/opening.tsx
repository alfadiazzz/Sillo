import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import type { Film } from './film';
import PanelContent, { panelClass } from './panels';
import { PARTS } from './parts';
import type { PartId } from './parts';
import { FILM_SCREENS } from './steps';
import type { Choice, Scent, SizeOption } from './types';

const Scene = lazy(() => import('./scene'));

/** Nama berkas gambar diam tiap langkah di public/images/beranda. */
const STILLS = [
    'pembuka',
    'terurai',
    'dituang',
    'ditutup',
    'ukuran',
    'wangi',
] as const;

/** Potongan gambar per bentuk layar, supaya botolnya tidak pernah terpotong. */
const CROPS = [
    { crop: 'tegak', media: '(max-aspect-ratio: 62/100)' },
    { crop: 'sedang', media: '(max-aspect-ratio: 1/1)' },
    { crop: 'mendatar', media: '(max-aspect-ratio: 3/2)' },
] as const;

/** `wait` = gambar pembuka tampil dan kode 3D belum diminta. */
type Mode = 'wait' | 'still' | 'lite' | 'full';

export function chooseMode(): Mode {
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

/** Kalau adegan gagal dimuat, versi gambar diam menggantikannya. */
export class SceneBoundary extends Component<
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

export function Still({
    name,
    first = false,
    className = '',
}: {
    name: string;
    /** Gambar pembuka dimuat lebih dulu. */
    first?: boolean;
    className?: string;
}) {
    return (
        <picture
            className={`pointer-events-none absolute inset-0 ${className}`}
        >
            {CROPS.map(({ crop, media }) => (
                <source
                    key={crop}
                    media={media}
                    srcSet={`/images/beranda/${name}-${crop}.webp`}
                />
            ))}
            <img
                src={`/images/beranda/${name}-lebar.webp`}
                alt=""
                fetchPriority={first ? 'high' : undefined}
                loading={first ? undefined : 'lazy'}
                className="size-full object-cover"
            />
        </picture>
    );
}

export default function Opening({
    sizes,
    scents,
}: {
    sizes: SizeOption[];
    scents: Scent[];
}) {
    const section = useRef<HTMLElement>(null);
    const panels = useRef<(HTMLElement | null)[]>([]);
    const names = useRef<Partial<Record<PartId, HTMLElement | null>>>({});
    const film = useRef<Film>(null);
    /** Langkah yang sedang dilihat saat adegan berganti ke gambar diam. */
    const resumeAt = useRef<number | null>(null);
    const [mode, setMode] = useState<Mode>('wait');
    const [ready, setReady] = useState(false);
    const [choice, setChoice] = useState<Choice>({
        size: 50,
        scent: scents[0]?.id ?? 0,
    });
    const choose = (next: Partial<Choice>) =>
        setChoice((current) => ({ ...current, ...next }));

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

    useEffect(() => {
        const step = resumeAt.current;

        if (mode === 'still' && step) {
            section.current?.children[step].scrollIntoView();
            resumeAt.current = null;
        }
    }, [mode]);

    const fallBack = () => {
        const box = section.current?.getBoundingClientRect();
        // Pembeli yang sudah melewati adegan tidak perlu dipindahkan.
        resumeAt.current =
            box && box.bottom > 0 ? (film.current?.current() ?? null) : null;
        setMode('still');
    };

    const content = (step: number) => (
        <PanelContent
            step={step}
            sizes={sizes}
            scents={scents}
            choice={choice}
            onChoose={choose}
        />
    );

    if (mode === 'still') {
        return (
            <section
                ref={section}
                id="adegan"
                data-latar="gelap"
                aria-label="Botol Sillo"
                className="bg-foreground text-[#f4efe6]"
            >
                {STILLS.map((name, step) => (
                    <div
                        key={name}
                        className="relative h-svh min-h-[34rem] overflow-hidden"
                    >
                        <Still name={name} first={step === 0} />
                        <div className={panelClass(step)}>
                            {step === 1 ? (
                                <ul
                                    aria-label="Bagian botol"
                                    className="space-y-1 text-lg max-md:columns-2 md:space-y-3 md:text-2xl"
                                >
                                    {PARTS.map(({ id, name: part }) => (
                                        <li key={id}>{part}</li>
                                    ))}
                                </ul>
                            ) : (
                                content(step)
                            )}
                        </div>
                    </div>
                ))}
            </section>
        );
    }

    return (
        <section
            ref={section}
            id="adegan"
            data-latar="gelap"
            aria-label="Botol Sillo"
            style={{ height: `${(FILM_SCREENS + 1) * 100}svh` }}
            className="relative bg-foreground text-[#f4efe6]"
        >
            {/* Panggungnya setinggi layar saat bilah browser mengecil, supaya bawahnya tidak pernah kosong. */}
            <div className="sticky top-0 h-svh">
                <div className="absolute inset-x-0 top-0 h-lvh overflow-hidden">
                    {mode !== 'wait' && (
                        <div className="absolute inset-0">
                            <SceneBoundary onFail={fallBack}>
                                <Suspense fallback={null}>
                                    <Scene
                                        section={section}
                                        panels={panels}
                                        names={names}
                                        film={film}
                                        lite={mode === 'lite'}
                                        scents={scents}
                                        choice={choice}
                                        onReady={() => setReady(true)}
                                        onTooSlow={fallBack}
                                    />
                                </Suspense>
                            </SceneBoundary>
                        </div>
                    )}
                </div>
                <Still
                    name={STILLS[0]}
                    first
                    className={`transition-opacity duration-700 ${ready ? 'opacity-0' : ''}`}
                />

                {STILLS.map((name, step) => (
                    <div
                        key={name}
                        ref={(element) => {
                            panels.current[step] = element;
                        }}
                        onFocus={(event) => {
                            // Tombol Tab bisa mencapai langkah yang belum tampil.
                            if (event.target.matches(':focus-visible')) {
                                film.current?.goTo(step);
                            }
                        }}
                        className={`${panelClass(step)} ${step === 0 ? '' : 'pointer-events-none opacity-0'}`}
                    >
                        {step === 1 ? null : content(step)}
                    </div>
                ))}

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
            </div>
        </section>
    );
}
