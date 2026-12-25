import { useEffect, useMemo } from 'react';
import type { RefObject } from 'react';
import { CanvasTexture, Object3D } from 'three';
import type { SpotLight } from 'three';

const SIZE = 512;

/** Pola jendela dua kolom tiga baris. Tepinya dibuat lembut supaya palangnya terasa jauh. */
const WINDOW = [128, 266].flatMap((x) =>
    [66, 200, 334].map((y) => [x, y, 118, 114] as const),
);

type Pane = readonly [x: number, y: number, width: number, height: number];

function createWindowPattern(panes: readonly Pane[]): CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#000';
    context.fillRect(0, 0, SIZE, SIZE);

    // Safari belum mendukung context.filter, jadi tepi lembut dibuat dari bayangan.
    context.shadowColor = '#fff';
    context.shadowBlur = 11;
    context.shadowOffsetX = SIZE * 2;
    context.fillStyle = '#fff';

    for (const [x, y, width, height] of panes) {
        context.fillRect(x - SIZE * 2, y, width, height);
    }

    return new CanvasTexture(canvas);
}

export default function WindowLight({
    lightRef,
    shadowSize,
    panes = WINDOW,
    position = [-6.5, 6.6, 7.5],
    aim = [0.6, 1.1, -1.4],
    angle = 0.42,
    depth = [0.5, 500],
}: {
    lightRef?: RefObject<SpotLight | null>;
    shadowSize: number;
    /** Bidang terang di pola 512 x 512. */
    panes?: readonly Pane[];
    position?: [number, number, number];
    aim?: [number, number, number];
    angle?: number;
    /** Jarak terdekat dan terjauh bayangan. Rentang sempit membuat tepinya bersih. */
    depth?: [near: number, far: number];
}) {
    const pattern = useMemo(() => createWindowPattern(panes), [panes]);
    const target = useMemo(() => new Object3D(), []);

    useEffect(() => () => pattern.dispose(), [pattern]);

    return (
        <>
            <primitive object={target} position={aim} />
            <spotLight
                ref={lightRef}
                target={target}
                map={pattern}
                color="#f6efdc"
                position={position}
                angle={angle}
                penumbra={0.2}
                decay={0}
                intensity={7}
                castShadow
                shadow-mapSize={[shadowSize, shadowSize]}
                shadow-camera-near={depth[0]}
                shadow-camera-far={depth[1]}
                shadow-radius={9}
                shadow-blurSamples={18}
                shadow-bias={-0.0004}
                shadow-normalBias={0.02}
            />
        </>
    );
}
