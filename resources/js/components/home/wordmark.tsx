import { useEffect, useMemo } from 'react';
import type { RefObject } from 'react';
import { ShapeGeometry } from 'three';
import type { BufferGeometry, MeshStandardMaterial } from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import type { StrokeStyle } from 'three/addons/loaders/SVGLoader.js';
import logo from '../../../../docs/brand/svg/sillo-logo-untuk-latar-gelap.svg?raw';
import { WORD_UNITS } from './layout';

/** Pusat huruf di berkas logo. */
const CENTER = { x: 161.5, y: 103.5 };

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

function readLogo(): Piece[] {
    const pieces: Piece[] = [];

    for (const path of new SVGLoader().parse(logo).paths) {
        const style = path.userData?.style as StrokeStyle & {
            stroke?: string;
            fill?: string;
        };

        if (style.stroke && style.stroke !== 'none') {
            for (const subPath of path.subPaths) {
                const geometry = SVGLoader.pointsToStroke(
                    subPath.getPoints(48),
                    style,
                );

                if (geometry) {
                    pieces.push({ geometry, color: style.stroke });
                }
            }
        }

        if (style.fill && style.fill !== 'none') {
            pieces.push({
                geometry: new ShapeGeometry(path.toShapes(), 24),
                color: style.fill,
            });
        }
    }

    return pieces.map(({ geometry, color }) => ({
        geometry: toWall(geometry),
        color,
    }));
}

/** Kata SILLO raksasa, dibaca langsung dari berkas logo tanpa digambar ulang. */
export default function Wordmark({
    materialsRef,
}: {
    materialsRef: RefObject<MeshStandardMaterial[]>;
}) {
    const pieces = useMemo(readLogo, []);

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
