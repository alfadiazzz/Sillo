import { useGLTF, useTexture } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import {
    ACESFilmicToneMapping,
    MathUtils,
    SRGBColorSpace,
    VSMShadowMap,
} from 'three';
import type { CanvasTexture } from 'three';
import { bottleUrl, createBottle } from './bottle';
import { createLabelTexture } from './label-texture';
import { createShared } from './materials';
import Reflections from './reflections';
import { Prepare } from './scene';
import WindowLight from './window-light';

/** Foto cetak di lantai: letak x dan z, lalu putarannya. */
const PRINTS = [
    { src: '/images/beranda/foto-bahan.webp', at: [-3.7, -1.7], turn: 0.2 },
    { src: '/images/beranda/foto-ukuran.webp', at: [4.2, -1.3], turn: -0.3 },
    { src: '/images/beranda/foto-tuang.webp', at: [-3.1, 1.7], turn: -0.1 },
    { src: '/images/beranda/foto-lima.webp', at: [3.2, 2], turn: 0.14 },
    { src: '/images/beranda/foto-tutup.webp', at: [0.3, 3.45], turn: 0.05 },
] as const;
const PRINT_SOURCES = PRINTS.map(({ src }) => src);

/** Tiga bidang panjang, jatuh menyerong di lantai karena cahayanya dari samping. */
const STRIPES = [
    [92, 40, 92, 432],
    [204, 40, 128, 432],
    [352, 40, 74, 432],
] as const;

function Prints() {
    const textures = useTexture([...PRINT_SOURCES], (loaded) =>
        loaded.forEach((texture) => {
            texture.colorSpace = SRGBColorSpace;
            texture.anisotropy = 8;
        }),
    );

    // Di layar tegak fotonya merapat ke botol dan menyebar ke atas dan bawah.
    const portrait = useThree(({ size }) => size.width < size.height);

    return PRINTS.map(({ src, at, turn }, index) => (
        <group
            key={src}
            position={
                portrait
                    ? [at[0] * 0.6, 0.03, at[1] * 1.6]
                    : [at[0], 0.03, at[1]]
            }
            rotation-y={turn}
            scale={portrait ? 0.75 : 0.9}
        >
            <mesh castShadow receiveShadow>
                <boxGeometry args={[2.86, 0.03, 2.18]} />
                <meshStandardMaterial color="#b9b3a4" roughness={0.8} />
            </mesh>
            <mesh
                position={[0, 0.017, 0]}
                rotation-x={-Math.PI / 2}
                receiveShadow
            >
                <planeGeometry args={[2.64, 1.98]} />
                <meshStandardMaterial
                    map={textures[index]}
                    color="#b4b0a6"
                    roughness={0.7}
                />
            </mesh>
        </group>
    ));
}

function World({
    label,
    progress,
    onReady,
}: {
    label: CanvasTexture;
    progress: RefObject<number>;
    onReady: () => void;
}) {
    const { nodes } = useGLTF(bottleUrl, false, false);
    const invalidate = useThree((state) => state.invalidate);
    const frames = useRef(0);
    const world = useMemo(() => {
        const shared = createShared(true, label);

        return { shared, bottle: createBottle(nodes, shared) };
    }, [nodes, label]);

    useEffect(
        () => () =>
            Object.values(world.shared).forEach((item) => item.dispose()),
        [world],
    );

    useFrame(({ camera, size }) => {
        const t = MathUtils.smoothstep(progress.current, 0.25, 1);
        const wide = size.width / size.height;
        // Kamera turun dan berputar sedikit selama tintanya membuka.
        const distance =
            (12.4 - t * 1.1) * MathUtils.clamp(1.45 / wide, 1, 1.5);
        const tilt = MathUtils.lerp(1.02, 0.74, t);
        const turn = MathUtils.lerp(-0.42, 0, t);

        camera.position.set(
            Math.sin(turn) * Math.cos(tilt) * distance,
            Math.sin(tilt) * distance,
            Math.cos(turn) * Math.cos(tilt) * distance,
        );
        camera.lookAt(0, 1.05, 0.55);
        world.bottle.root.rotation.y = MathUtils.lerp(-0.9, 0.12, t);

        frames.current += 1;

        if (frames.current < 3) {
            invalidate();
        } else if (frames.current === 3) {
            onReady();
        }
    });

    return (
        <>
            <hemisphereLight args={['#c4d2c9', '#7c8c83', 1.5]} />
            <WindowLight
                shadowSize={2048}
                panes={STRIPES}
                position={[-9, 9.5, 6]}
                aim={[0.4, 0, -0.2]}
                angle={0.6}
                depth={[7, 24]}
            />
            <mesh rotation-x={-Math.PI / 2} receiveShadow>
                <planeGeometry args={[60, 60]} />
                <meshStandardMaterial color="#2b3a33" roughness={0.9} />
            </mesh>
            <primitive object={world.bottle.root} />
            <Prints />
            <Reflections />
        </>
    );
}

/** Adegan penutup. Hanya menggambar saat halaman digulir. */
export default function ClosingScene({
    progress,
    draw,
    visible,
    onReady,
}: {
    progress: RefObject<number>;
    /** Diisi di sini, dipanggil halaman setiap posisi gulir berubah. */
    draw: RefObject<(() => void) | null>;
    visible: boolean;
    onReady: () => void;
}) {
    const [label, setLabel] = useState<CanvasTexture | null>(null);
    const [compiled, setCompiled] = useState(false);

    useEffect(() => {
        let made: CanvasTexture | null = null;
        let gone = false;

        void createLabelTexture().then((texture) => {
            if (gone) {
                texture.dispose();
            } else {
                made = texture;
                setLabel(texture);
            }
        });

        return () => {
            gone = true;
            made?.dispose();
            draw.current = null;
        };
    }, [draw]);

    if (!label) {
        return null;
    }

    return (
        <Canvas
            aria-hidden="true"
            frameloop={visible && compiled ? 'demand' : 'never'}
            dpr={[1, 1.75]}
            shadows={{ type: VSMShadowMap }}
            camera={{ fov: 30, near: 0.5, far: 60 }}
            gl={{
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: ACESFilmicToneMapping,
                toneMappingExposure: 1.05,
            }}
            onCreated={(state) => {
                draw.current = state.invalidate;
                state.gl.debug.checkShaderErrors = import.meta.env.DEV;
            }}
        >
            <Suspense fallback={null}>
                <World label={label} progress={progress} onReady={onReady} />
                <Prepare onDone={() => setCompiled(true)} />
            </Suspense>
        </Canvas>
    );
}
