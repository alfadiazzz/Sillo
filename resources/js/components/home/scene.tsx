import { useGLTF } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { ACESFilmicToneMapping, VSMShadowMap } from 'three';
import type { CanvasTexture } from 'three';
import { bottleUrl } from './bottle';
import { createFilm, createPose } from './film';
import type { Film } from './film';
import { createLabelTexture } from './label-texture';
import { FOV } from './layout';
import { PARTS } from './parts';
import type { PartId } from './parts';
import Stage from './stage';
import type { Choice, Scent } from './types';

/** Batas kelancaran sebelum kualitas diturunkan. */
const SLOW_FRAME = 1 / 30;
/** Di bawah 10 fps, menurunkan resolusi tidak akan cukup. */
const HOPELESS_FRAME = 1 / 10;
/** Satu pengukuran selesai setelah sekian frame atau sekian detik. */
const SAMPLES = 40;
const SAMPLE_SECONDS = 2;
/** Awal adegan dilewati, karena shader masih disiapkan. */
const WARM_UP = 25;
const WARM_UP_SECONDS = 2;

/** Memantau waktu antar frame dan melapor saat titik tengahnya di bawah 30 fps. */
function FrameWatch({ onSlow }: { onSlow: (hopeless: boolean) => void }) {
    const watch = useRef({
        warm: false,
        paused: false,
        frames: [] as number[],
        time: 0,
    });

    useFrame((_, delta) => {
        const now = watch.current;

        // Satu jeda panjang berarti halaman tadi diam. Dua berturut-turut berarti lambat.
        if (delta > 1 && !now.paused) {
            now.paused = true;

            return;
        }

        now.paused = delta > 1;
        now.frames.push(delta);
        now.time += delta;

        const [count, seconds] = now.warm
            ? [SAMPLES, SAMPLE_SECONDS]
            : [WARM_UP, WARM_UP_SECONDS];

        if (now.frames.length < count && now.time < seconds) {
            return;
        }

        const sorted = now.frames.sort((a, b) => a - b);
        const middle = sorted[Math.floor(sorted.length / 2)];
        const measured = now.warm;
        now.frames = [];
        now.time = 0;
        now.warm = true;

        if (measured && middle > SLOW_FRAME) {
            now.warm = false;
            onSlow(middle > HOPELESS_FRAME);
        }
    });

    return null;
}

/**
 * Menyiapkan shader semua benda sebelum frame pertama tanpa menahan halaman,
 * termasuk benda yang baru muncul di langkah berikutnya.
 */
export function Prepare({ onDone }: { onDone: () => void }) {
    const gl = useThree((state) => state.gl);
    const scene = useThree((state) => state.scene);
    const camera = useThree((state) => state.camera);
    const done = useRef(onDone);

    useEffect(() => {
        let gone = false;

        void gl.compileAsync(scene, camera).then(() => {
            if (!gone) {
                done.current();
            }
        });

        return () => {
            gone = true;
        };
    }, [gl, scene, camera]);

    return null;
}

export default function Scene({
    section,
    panels,
    names,
    film,
    lite,
    scents,
    choice,
    onReady,
    onTooSlow,
}: {
    section: RefObject<HTMLElement | null>;
    panels: RefObject<(HTMLElement | null)[]>;
    names: RefObject<Partial<Record<PartId, HTMLElement | null>>>;
    /** Diisi di sini, dipakai halaman untuk pindah langkah. */
    film: RefObject<Film | null>;
    /** Kaca murah dan resolusi lebih rendah untuk HP. */
    lite: boolean;
    scents: Scent[];
    choice: Choice;
    onReady: () => void;
    onTooSlow: () => void;
}) {
    const pose = useMemo(createPose, []);
    const invalidate = useRef<(() => void) | null>(null);
    const [labels, setLabels] = useState<CanvasTexture[] | null>(null);
    const [visible, setVisible] = useState(true);
    const [compiled, setCompiled] = useState(false);
    const steps = [lite ? 1.5 : 2, 1, 0.75];
    const [level, setLevel] = useState(0);

    useEffect(() => {
        let made: CanvasTexture[] = [];
        let gone = false;

        void Promise.all([
            createLabelTexture(),
            ...scents.map(createLabelTexture),
        ]).then((result) => {
            made = result;

            if (gone) {
                made.forEach((texture) => texture.dispose());
            } else {
                setLabels(result);
            }
        });

        return () => {
            gone = true;
            made.forEach((texture) => texture.dispose());
        };
    }, [scents]);

    useEffect(() => () => useGLTF.clear(bottleUrl), []);

    useEffect(() => {
        if (!section.current) {
            return;
        }

        const observer = new IntersectionObserver(([entry]) =>
            setVisible(entry.isIntersecting),
        );
        observer.observe(section.current);

        const made = createFilm({
            section: section.current,
            panels: panels.current.filter((item) => item !== null),
            names: PARTS.map(({ id }) => names.current[id]).filter(
                (item): item is HTMLElement => Boolean(item),
            ),
            pose,
            onChange: () => invalidate.current?.(),
        });
        film.current = made;

        return () => {
            observer.disconnect();
            made.stop();
            film.current = null;
        };
    }, [section, panels, names, film, pose]);

    if (!labels) {
        return null;
    }

    const slower = (hopeless: boolean) => {
        if (import.meta.env.VITE_SCENE_LOCKED) {
            return;
        }

        if (!hopeless && level < steps.length - 1) {
            setLevel(level + 1);
        } else {
            onTooSlow();
        }
    };

    return (
        <Canvas
            aria-hidden="true"
            frameloop={visible && compiled ? 'demand' : 'never'}
            dpr={[Math.min(1, steps[level]), steps[level]]}
            shadows={{ type: VSMShadowMap }}
            camera={{ fov: FOV, near: 0.5, far: 60 }}
            gl={{
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: ACESFilmicToneMapping,
                toneMappingExposure: 1.05,
            }}
            onCreated={(state) => {
                invalidate.current = state.invalidate;
                // Pemeriksaan ini menahan halaman sampai tiap shader selesai.
                state.gl.debug.checkShaderErrors = import.meta.env.DEV;
            }}
        >
            <FrameWatch onSlow={slower} />
            <Suspense fallback={null}>
                <Stage
                    section={section}
                    pose={pose}
                    names={names}
                    refractive={!lite}
                    labels={labels}
                    scents={scents}
                    choice={choice}
                    onReady={onReady}
                />
                <Prepare onDone={() => setCompiled(true)} />
            </Suspense>
        </Canvas>
    );
}
