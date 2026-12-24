import { Environment, Lightformer } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { ACESFilmicToneMapping, VSMShadowMap, Vector3 } from 'three';
import type {
    CanvasTexture,
    Group,
    MeshStandardMaterial,
    Object3D,
    PerspectiveCamera,
    SpotLight,
} from 'three';
import Bottle, { releaseBottle } from './bottle';
import type { BottleParts } from './bottle';
import { createFilm, createPose } from './film';
import type { Pose } from './film';
import { createLabelTexture } from './label-texture';
import { arrange, FOV, LIFT, WALL_Z } from './layout';
import { PARTS } from './parts';
import type { PartId } from './parts';
import LiquidLight from './liquid-light';
import WindowLight from './window-light';
import Wordmark from './wordmark';

const TURN_SECONDS = 60;
/** Putaran awal, supaya label melewati posisi depan sesaat setelah adegan tampil. */
const TURN_START = -0.07;

/** Titik di botol yang ditunjuk garis nama, dalam koordinat bagian itu. */
const ANCHORS: Record<PartId, [number, number, number]> = {
    tutup: [0.33, 2.75, 0],
    penyemprot: [0.18, 2.65, 0],
    cincin: [0.31, 2.34, 0],
    kaca: [0.45, 1.05, 0],
    label: [0, 0.45, 0.4],
};

type SceneProps = {
    pose: Pose;
    names: RefObject<Partial<Record<PartId, HTMLElement | null>>>;
    refractive: boolean;
    label: CanvasTexture;
    onReady: () => void;
};

/** Sudut dilipat ke rentang -PI sampai PI supaya label selalu kembali lewat jalan terdekat. */
const wrap = (angle: number) =>
    angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));

function Stage({ pose, names, refractive, label, onReady }: SceneProps) {
    const bottle = useRef<Group>(null);
    const parts = useRef<BottleParts>(null);
    const light = useRef<SpotLight>(null);
    const word = useRef<Group>(null);
    const spill = useRef<Group>(null);
    const wordMaterials = useRef<MeshStandardMaterial[]>([]);
    const turn = useRef(TURN_START);
    const frames = useRef(0);
    const point = useMemo(() => new Vector3(), []);
    const invalidate = useThree((state) => state.invalidate);

    useFrame(({ camera, size }, delta) => {
        const view = arrange(size.width / size.height, pose);
        const lens = camera as PerspectiveCamera;

        lens.position.set(0, view.camera.y, view.camera.z);
        lens.lookAt(0, view.camera.look, 0);
        lens.updateMatrixWorld();

        if (word.current) {
            word.current.position.set(0, view.word.y, WALL_Z + 0.03);
            word.current.scale.setScalar(view.word.width);
            word.current.visible = pose.word > 0;
            wordMaterials.current.forEach((material) => {
                material.opacity = pose.word;
            });
        }

        if (light.current) {
            light.current.position.x = -6.5 + pose.light * 0.9;
        }

        if (!bottle.current || !parts.current) {
            return;
        }

        const settled = 1 - pose.camera;

        // Botol hanya berputar sendiri di langkah pembuka.
        if (pose.camera === 0) {
            turn.current += Math.min(delta, 0.1) / TURN_SECONDS;
            invalidate();
        }

        bottle.current.position.x = view.bottleX;

        if (spill.current) {
            spill.current.position.x = view.bottleX;
        }

        bottle.current.rotation.y = wrap(turn.current * Math.PI * 2) * settled;

        const { tutup, penyemprot, cincin, label: paper } = parts.current;
        tutup.position.y = pose.tutup * LIFT.tutup;
        penyemprot.position.y = pose.penyemprot * LIFT.penyemprot;
        cincin.position.y = pose.cincin * LIFT.cincin;
        paper.position.x = pose.label * view.labelShift;
        paper.position.z = Math.sin(pose.label * Math.PI) * 0.35;
        bottle.current.updateWorldMatrix(true, true);

        for (const { id } of PARTS) {
            const element = names.current[id];

            if (!element) {
                continue;
            }

            point.set(...ANCHORS[id]);
            (parts.current[id] as Object3D).localToWorld(point).project(lens);
            const x = (point.x * 0.5 + 0.5) * size.width;
            const y = (0.5 - point.y * 0.5) * size.height;
            element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        }

        // Gambar diam baru diganti setelah beberapa frame benar-benar tergambar.
        frames.current += 1;

        if (frames.current === 3) {
            onReady();
        } else if (frames.current < 3) {
            invalidate();
        }
    });

    return (
        <>
            <hemisphereLight args={['#c4d2c9', '#7c8c83', 1.6]} />
            <WindowLight
                lightRef={light}
                shadowSize={refractive ? 2048 : 1024}
            />

            <mesh position={[0, 6, WALL_Z]} receiveShadow>
                <planeGeometry args={[60, 24]} />
                <meshStandardMaterial color="#26332d" roughness={0.95} />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} receiveShadow>
                <planeGeometry args={[60, 40]} />
                <meshStandardMaterial color="#212d28" roughness={0.8} />
            </mesh>

            <group ref={word}>
                <Wordmark materialsRef={wordMaterials} />
            </group>
            <Bottle
                groupRef={bottle}
                partsRef={parts}
                refractive={refractive}
                label={label}
            />
            <LiquidLight groupRef={spill} />

            {/* Pantulan kaca: jendela di kiri, dua bidang tipis di belakang untuk garis tepi, langit-langit redup. */}
            <Environment resolution={256} frames={1}>
                <color attach="background" args={['#0b120f']} />
                <Lightformer
                    form="rect"
                    color="#fff0d2"
                    intensity={5}
                    position={[-5, 3, 3]}
                    scale={[1.6, 5, 1]}
                />
                <Lightformer
                    form="rect"
                    color="#dfeae3"
                    intensity={2.2}
                    position={[5, 2, 0.5]}
                    scale={[0.7, 6, 1]}
                />
                <Lightformer
                    form="rect"
                    color="#dfeae3"
                    intensity={3}
                    position={[-4, 2, -3.5]}
                    scale={[0.8, 6, 1]}
                />
                <Lightformer
                    form="rect"
                    color="#fff0d2"
                    intensity={3}
                    position={[4, 2, -3.5]}
                    scale={[0.8, 6, 1]}
                />
                <Lightformer
                    form="rect"
                    color="#8fa699"
                    intensity={0.7}
                    position={[0, 7, 0]}
                    rotation-x={Math.PI / 2}
                    scale={[8, 4, 1]}
                />
            </Environment>
        </>
    );
}

export default function Scene({
    section,
    intro,
    names,
    lite,
    onReady,
}: {
    section: RefObject<HTMLElement | null>;
    intro: RefObject<HTMLElement | null>;
    names: SceneProps['names'];
    /** Kaca murah dan resolusi lebih rendah untuk HP. */
    lite: boolean;
    onReady: () => void;
}) {
    const pose = useMemo(createPose, []);
    const invalidate = useRef<(() => void) | null>(null);
    const [label, setLabel] = useState<CanvasTexture | null>(null);
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        let texture: CanvasTexture | null = null;
        let gone = false;

        void createLabelTexture().then((result) => {
            if (gone) {
                result.dispose();

                return;
            }

            texture = result;
            setLabel(result);
        });

        return () => {
            gone = true;
            texture?.dispose();
            releaseBottle();
        };
    }, []);

    useEffect(() => {
        if (!section.current || !intro.current) {
            return;
        }

        const observer = new IntersectionObserver(([entry]) =>
            setVisible(entry.isIntersecting),
        );
        observer.observe(section.current);

        const stop = createFilm({
            section: section.current,
            intro: intro.current,
            names: PARTS.map(({ id }) => names.current[id]).filter(
                (item): item is HTMLElement => Boolean(item),
            ),
            pose,
            onChange: () => invalidate.current?.(),
        });

        return () => {
            observer.disconnect();
            stop();
        };
    }, [section, intro, names, pose]);

    if (!label) {
        return null;
    }

    return (
        <Canvas
            aria-hidden="true"
            frameloop={visible ? 'demand' : 'never'}
            dpr={[1, lite ? 1.5 : 2]}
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
            }}
        >
            <Suspense fallback={null}>
                <Stage
                    pose={pose}
                    names={names}
                    refractive={!lite}
                    label={label}
                    onReady={onReady}
                />
            </Suspense>
        </Canvas>
    );
}
