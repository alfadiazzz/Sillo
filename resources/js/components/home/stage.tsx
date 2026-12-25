import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import { Color, MathUtils, Vector3 } from 'three';
import type {
    CanvasTexture,
    Group,
    MeshStandardMaterial,
    PerspectiveCamera,
    SpotLight,
} from 'three';
import { bottleUrl, createBottle, setFill } from './bottle';
import { createDrops } from './drops';
import type { Pose } from './film';
import Ingredients from './ingredients';
import { arrange, BOTTLE_SCALE, LIFT, WALL_Z } from './layout';
import LiquidLight from './liquid-light';
import { createLiquid, createPaper, createShared, GOLD } from './materials';
import { PARTS } from './parts';
import type { PartId } from './parts';
import type { Choice, Scent } from './types';
import WindowLight from './window-light';
import Wordmark from './wordmark';

const TURN_SECONDS = 60;
/** Putaran awal, supaya label melewati posisi depan sesaat setelah adegan tampil. */
const TURN_START = -0.07;
const FULL_TURN = Math.PI * 2;
/** Tinggi botol 2 dan 5 ml sebelum turun, di atas tepi layar. */
const TRIO_DROP = 6;

/** Titik di botol yang ditunjuk garis nama, dalam koordinat bagian itu. */
const ANCHORS: Record<PartId, [number, number, number]> = {
    tutup: [0.33, 2.75, 0],
    penyemprot: [0.18, 2.65, 0],
    cincin: [0.31, 2.34, 0],
    kaca: [0.45, 1.05, 0],
    label: [0, 0.45, 0.4],
};

/** Sudut dilipat ke rentang -PI sampai PI supaya label selalu kembali lewat jalan terdekat. */
const wrap = (angle: number) =>
    angle - FULL_TURN * Math.round(angle / FULL_TURN);

export type StageProps = {
    pose: Pose;
    names: RefObject<Partial<Record<PartId, HTMLElement | null>>>;
    refractive: boolean;
    /** Label polos, lalu satu label per parfum. */
    labels: CanvasTexture[];
    scents: Scent[];
    choice: Choice;
    onReady: () => void;
};

export default function Stage({
    pose,
    names,
    refractive,
    labels,
    scents,
    choice,
    onReady,
}: StageProps) {
    const { nodes } = useGLTF(bottleUrl, false, false);
    const light = useRef<SpotLight>(null);
    const word = useRef<Group>(null);
    const spill = useRef<Group>(null);
    const wordMaterials = useRef<MeshStandardMaterial[]>([]);
    const point = useMemo(() => new Vector3(), []);
    const tint = useMemo(() => new Color(), []);
    const view = useRef({ x: 0, portrait: false });
    const motion = useRef({
        turn: TURN_START,
        frames: 0,
        forward: { 20: 0, 50: 0, 100: 0 } as Record<number, number>,
        /** Parfum yang labelnya sedang terpasang, dan putaran saat berganti. */
        shown: 0,
        swap: 1,
    });
    const invalidate = useThree((state) => state.invalidate);
    const currentScent = Math.max(
        0,
        scents.findIndex(({ id }) => id === choice.scent),
    );

    const world = useMemo(() => {
        const shared = createShared(refractive, labels[0]);
        const liquid = createLiquid();
        const paper = createPaper(labels[0]);

        return {
            shared,
            liquid,
            paper,
            main: createBottle(nodes, shared, { liquid, paper }),
            small: createBottle(nodes, shared),
            medium: createBottle(nodes, shared),
            drops: createDrops(),
        };
    }, [nodes, refractive, labels]);

    useEffect(
        () => () => {
            Object.values(world.shared).forEach((item) => item.dispose());
            world.liquid.dispose();
            world.paper.dispose();
            world.drops.dispose();
            [world.main.liquid, ...Object.values(world.main.parts)].forEach(
                (mesh) => mesh.geometry.dispose(),
            );
        },
        [world],
    );

    // Pilihan baru perlu digambar walaupun halaman tidak digulir.
    useEffect(() => invalidate(), [choice, invalidate]);

    useFrame(({ camera, size }, rawDelta) => {
        const delta = Math.min(rawDelta, 0.05);
        const now = motion.current;
        const shot = arrange(size.width / size.height, pose);
        const lens = camera as PerspectiveCamera;
        const { main, small, medium, drops, liquid, paper } = world;

        view.current.x = shot.bottleX;
        view.current.portrait = shot.portrait;
        lens.position.set(0, shot.camera.y, shot.camera.z);
        lens.lookAt(0, shot.camera.look, 0);
        lens.updateMatrixWorld();

        if (word.current) {
            word.current.position.set(0, shot.word.y, WALL_Z + 0.03);
            word.current.scale.setScalar(shot.word.width);
            word.current.visible = pose.word > 0;
            wordMaterials.current.forEach((material) => {
                material.opacity = pose.word;
            });
        }

        if (light.current) {
            light.current.position.x = -6.5 + pose.light * 0.9;
        }

        // Ukuran yang dipilih maju ke depan, hanya di langkah pilih ukuran.
        let settling = false;

        for (const key of [20, 50, 100]) {
            const target = choice.size === key ? 1 : 0;
            const next = MathUtils.damp(now.forward[key], target, 7, delta);
            settling ||= Math.abs(next - target) > 0.002;
            now.forward[key] = next;
        }

        const forward = (key: number) => now.forward[key] * 0.95 * pose.trio;

        [small, medium].forEach((bottle, index) => {
            const key = index === 0 ? 20 : 50;
            // Yang kecil mendarat lebih dulu.
            const arrival = MathUtils.clamp(
                pose.trio * 1.25 - index * 0.25,
                0,
                1,
            );
            bottle.root.visible = pose.trio > 0;
            bottle.root.scale.setScalar(BOTTLE_SCALE[key]);
            bottle.root.position.set(
                shot.trio[index],
                TRIO_DROP * (1 - arrival),
                forward(key),
            );
            bottle.root.rotation.y = Math.atan2(
                -shot.trio[index],
                shot.camera.z,
            );
        });

        // Botol hanya berputar sendiri di langkah pembuka.
        if (pose.view === 0) {
            now.turn += delta / TURN_SECONDS;
            invalidate();
        }

        // Ganti parfum: botol berputar sekali, labelnya berganti saat membelakangi kamera.
        if (now.shown !== currentScent && now.swap === 1) {
            now.swap = pose.spin === 1 ? 0 : 1;
            now.shown = now.swap === 1 ? currentScent : now.shown;
        }

        if (now.swap < 1) {
            const next = Math.min(1, now.swap + delta / 1.1);

            if (now.swap < 0.5 && next >= 0.5) {
                now.shown = currentScent;
            }

            now.swap = next;
        }

        const branded = scents.length > 0 && pose.spin > 0.5;
        const map = labels[branded ? now.shown + 1 : 0];

        if (paper.map !== map) {
            paper.map = map;
        }

        tint.set(GOLD);

        if (scents.length > 0) {
            tint.lerp(scentColor(scents[currentScent].color), pose.spin);
        }

        const color = liquid.userData.tint.value;
        const before = color.getHex();

        if (now.swap < 1) {
            color.lerp(tint, 1 - Math.exp(-6 * delta));
        } else {
            color.copy(tint);
        }

        settling ||= now.swap < 1 || before !== color.getHex();

        const spin =
            scents.length > 0
                ? pose.spin + MathUtils.smootherstep(now.swap, 0, 1)
                : 0;
        const opening = Math.max(0, 1 - pose.view);

        main.root.position.set(shot.bottleX, 0, forward(100));
        main.root.rotation.y =
            Math.atan2(-shot.bottleX, shot.camera.z) +
            wrap(now.turn * FULL_TURN) * opening +
            spin * FULL_TURN;
        setFill(main, pose.fill);
        spill.current?.position.set(shot.bottleX, 0, forward(100));
        spill.current?.scale.setScalar(Math.max(0.001, pose.fill));

        const away = pose.away * LIFT.away;
        const { tutup, penyemprot, cincin, label } = main.parts;
        tutup.position.y = pose.tutup * LIFT.tutup + away;
        penyemprot.position.y = pose.penyemprot * LIFT.penyemprot + away;
        cincin.position.y = pose.cincin * LIFT.cincin + away;
        label.position.set(
            pose.label * shot.labelShift,
            away * 1.3,
            Math.sin(pose.label * Math.PI) * 0.35,
        );

        for (const part of [tutup, penyemprot, cincin, label]) {
            part.visible = pose.away < 1;
        }

        drops.update(pose.pour, pose.fill, shot.bottleX);
        main.root.updateWorldMatrix(true, true);

        if (pose.view > 0 && pose.view < 2) {
            for (const { id } of PARTS) {
                const element = names.current[id];

                if (element) {
                    point.set(...ANCHORS[id]);
                    main.parts[id].localToWorld(point).project(lens);
                    const x = (point.x * 0.5 + 0.5) * size.width;
                    const y = (0.5 - point.y * 0.5) * size.height;
                    element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
                }
            }
        }

        // Gambar diam baru diganti setelah beberapa frame benar-benar tergambar.
        now.frames += 1;

        if (now.frames === 3) {
            onReady();
        }

        if (settling || now.frames < 3) {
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

            <primitive object={world.main.root} />
            <primitive object={world.small.root} />
            <primitive object={world.medium.root} />
            <primitive object={world.drops.mesh} />
            <LiquidLight groupRef={spill} />

            {scents.length > 0 && (
                <Suspense fallback={null}>
                    <Ingredients
                        pose={pose}
                        scents={scents}
                        current={currentScent}
                        getView={() => view.current}
                    />
                </Suspense>
            )}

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

const scentColors = new Map<string, Color>();

/** Warna dari database, disimpan supaya tidak dibuat ulang tiap frame. */
function scentColor(hex: string): Color {
    let color = scentColors.get(hex);

    if (!color) {
        color = new Color(hex);
        scentColors.set(hex, color);
    }

    return color;
}
