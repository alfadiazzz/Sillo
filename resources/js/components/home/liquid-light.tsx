import { useEffect, useMemo } from 'react';
import type { RefObject } from 'react';
import { AdditiveBlending, CanvasTexture } from 'three';
import type { Group } from 'three';

/** Berkas tipis yang memudar menjauhi botol. */
function createSpill(): CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(256, 128);

    for (let y = 0; y < 128; y += 1) {
        for (let x = 0; x < 256; x += 1) {
            const along = x / 255;
            const across = Math.abs(y / 127 - 0.5) * 2;
            const fade = Math.min(1, along * 8) * (1 - along) ** 1.7;
            const core = Math.max(0, 1 - across / (0.35 + along * 0.6)) ** 1.5;
            const value = 255 * fade * core;
            const i = (y * 256 + x) * 4;
            image.data.set([value, value, value, 255], i);
        }
    }

    context.putImageData(image, 0, 0);

    return new CanvasTexture(canvas);
}

/** Cahaya jendela yang menembus cairan jatuh keemasan di lantai, searah bayangan botol. */
export default function LiquidLight({
    groupRef,
}: {
    groupRef: RefObject<Group | null>;
}) {
    const texture = useMemo(createSpill, []);

    useEffect(() => () => texture.dispose(), [texture]);

    return (
        <group ref={groupRef}>
            <group rotation-y={0.9}>
                <mesh position={[1.35, 0.012, 0]} rotation-x={-Math.PI / 2}>
                    <planeGeometry args={[2.1, 1.15]} />
                    <meshBasicMaterial
                        map={texture}
                        color="#b8802c"
                        blending={AdditiveBlending}
                        transparent
                        depthWrite={false}
                    />
                </mesh>
            </group>
        </group>
    );
}
