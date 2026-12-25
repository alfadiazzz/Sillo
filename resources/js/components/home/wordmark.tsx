import { useEffect, useMemo } from 'react';
import type { RefObject } from 'react';
import { ShapeGeometry } from 'three';
import type { BufferGeometry, MeshStandardMaterial } from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { bigWord } from './brand';
import { WORD_UNITS } from './layout';

/** Pusat huruf di kata-sillo.svg. */
const CENTER = { x: 672, y: 175.5 };

type Piece = { geometry: BufferGeometry; color: string };

/**
 * Sumbu Y berkas SVG mengarah ke bawah. Sesudah dibalik, urutan titik tiap
 * segitiga dirapikan supaya semuanya menghadap kamera dan terkena cahaya.
 */
function toWall(source: BufferGeometry): BufferGeometry {
    const geometry = source.index ? source.toNonIndexed() : source;

    if (geometry !== source) {
        source.dispose();
    }

    geometry.translate(-CENTER.x, -CENTER.y, 0);
    geometry.scale(1 / WORD_UNITS, -1 / WORD_UNITS, 1);

    const position = geometry.getAttribute('position');

    for (let i = 0; i < position.count; i += 3) {
        const [ax, ay] = [position.getX(i), position.getY(i)];
        const [bx, by] = [position.getX(i + 1), position.getY(i + 1)];
        const [cx, cy] = [position.getX(i + 2), position.getY(i + 2)];

        if ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay) < 0) {
            position.setXY(i + 1, cx, cy);
            position.setXY(i + 2, bx, by);
        }
    }

    geometry.computeVertexNormals();

    return geometry;
}

function readWord(): Piece[] {
    return new SVGLoader().parse(bigWord).paths.map((path) => ({
        geometry: toWall(new ShapeGeometry(path.toShapes(), 24)),
        color: (path.userData as { style: { fill: string } }).style.fill,
    }));
}

/** Kata SILLO raksasa, bentuknya dibaca langsung dari kata-sillo.svg. */
export default function Wordmark({
    materialsRef,
}: {
    materialsRef: RefObject<MeshStandardMaterial[]>;
}) {
    const pieces = useMemo(readWord, []);

    useEffect(
        () => () => pieces.forEach(({ geometry }) => geometry.dispose()),
        [pieces],
    );

    return pieces.map(({ geometry, color }, index) => (
        <mesh key={index} geometry={geometry} receiveShadow>
            <meshStandardMaterial
                ref={(material) => {
                    if (material) {
                        materialsRef.current[index] = material;
                    }
                }}
                transparent
                color={color}
                emissive={color}
                emissiveIntensity={0.42}
                roughness={0.9}
            />
        </mesh>
    ));
}
