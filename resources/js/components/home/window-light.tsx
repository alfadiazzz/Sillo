import { useEffect, useMemo } from 'react';
import type { RefObject } from 'react';
import { CanvasTexture, Object3D } from 'three';
import type { SpotLight } from 'three';

const SIZE = 512;

/** Pola jendela dua kolom tiga baris. Tepinya dibuat lembut supaya palangnya terasa jauh. */
function createWindowPattern(): CanvasTexture {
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

    for (const x of [128, 266]) {
        for (const y of [66, 200, 334]) {
            context.fillRect(x - SIZE * 2, y, 118, 114);
        }
    }

    return new CanvasTexture(canvas);
}

export default function WindowLight({
    lightRef,
    shadowSize,
}: {
    lightRef: RefObject<SpotLight | null>;
    shadowSize: number;
}) {
    const pattern = useMemo(createWindowPattern, []);
    const target = useMemo(() => new Object3D(), []);

    useEffect(() => () => pattern.dispose(), [pattern]);

    return (
        <>
            <primitive object={target} position={[0.6, 1.1, -1.4]} />
            <spotLight
                ref={lightRef}
                target={target}
                map={pattern}
                color="#f6efdc"
                position={[-6.5, 6.6, 7.5]}
                angle={0.42}
                penumbra={0.2}
                decay={0}
                intensity={7}
                castShadow
                shadow-mapSize={[shadowSize, shadowSize]}
                shadow-radius={9}
                shadow-blurSamples={18}
                shadow-bias={-0.0004}
                shadow-normalBias={0.02}
            />
        </>
    );
}
