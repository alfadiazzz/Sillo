import {
    InstancedMesh,
    MeshPhysicalMaterial,
    Object3D,
    SphereGeometry,
} from 'three';
import { surfaceAt } from './bottle';

const COUNT = 14;
/** Porsi perjalanan yang dipakai satu tetes untuk jatuh. */
const FALL = 0.16;
const TOP = 5.4;

export type Drops = { mesh: InstancedMesh; update: Drop; dispose: () => void };
type Drop = (pour: number, fill: number, x: number) => void;

/** Tetesan emas. Letaknya murni dari posisi gulir, jadi bisa berjalan mundur. */
export function createDrops(): Drops {
    const geometry = new SphereGeometry(0.055, 20, 14);
    const material = new MeshPhysicalMaterial({
        color: '#8a5414',
        emissive: '#c07a1e',
        emissiveIntensity: 0.55,
        roughness: 0.08,
        clearcoat: 1,
    });
    const mesh = new InstancedMesh(geometry, material, COUNT);
    const helper = new Object3D();
    mesh.frustumCulled = false;
    mesh.castShadow = true;

    return {
        mesh,
        update(pour, fill, x) {
            mesh.visible = pour > 0 && pour < 1;

            if (!mesh.visible) {
                return;
            }

            const bottom = surfaceAt(fill);

            for (let i = 0; i < COUNT; i += 1) {
                const start = (i / (COUNT - 1)) * (1 - FALL);
                const t = (pour - start) / FALL;
                const falling = t > 0 && t < 1;
                helper.position.set(x, TOP - (TOP - bottom) * t * t, 0);
                // Makin cepat jatuhnya, makin lonjong bentuknya.
                helper.scale.set(
                    falling ? 1 - 0.25 * t : 0,
                    falling ? 1 + 0.9 * t : 0,
                    falling ? 1 - 0.25 * t : 0,
                );
                helper.updateMatrix();
                mesh.setMatrixAt(i, helper.matrix);
            }

            mesh.instanceMatrix.needsUpdate = true;
        },
        dispose() {
            geometry.dispose();
            material.dispose();
            mesh.dispose();
        },
    };
}
