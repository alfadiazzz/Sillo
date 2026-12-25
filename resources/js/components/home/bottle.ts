import { Group } from 'three';
import type { Material, Mesh, Object3D } from 'three';
import bottleUrl from '../../../../docs/brand/3d/botol-sillo.glb?url';
import type { SharedMaterials } from './materials';
import type { PartId } from './parts';

export { bottleUrl };

export type BottleModel = {
    root: Group;
    parts: Record<PartId, Mesh>;
    liquid: Mesh;
};

/** Tinggi permukaan cairan saat morph `isi` 0 dan 1, dibaca dari model. */
export const surfaceAt = (fill: number) => 0.3 + 1.42 * fill;

export function setFill(bottle: BottleModel, fill: number) {
    bottle.liquid.morphTargetInfluences![0] = fill;
}

/** Satu botol dari model yang sama. Geometrinya dipakai bersama. */
export function createBottle(
    nodes: Record<string, Object3D>,
    materials: SharedMaterials,
    own: { liquid?: Material; paper?: Material } = {},
): BottleModel {
    const take = (name: string, material: Material) => {
        const mesh = nodes[name].clone() as Mesh;
        mesh.material = material;

        return mesh;
    };
    const parts = {
        tutup: take('tutup', materials.cap),
        penyemprot: take('penyemprot', materials.tube),
        cincin: take('cincin', materials.gold),
        kaca: take('kaca', materials.glass),
        label: take('label', own.paper ?? materials.paper),
    };
    const liquid = take('cairan', own.liquid ?? materials.liquid);
    const root = new Group();
    root.add(liquid, ...Object.values(parts));

    for (const mesh of [
        parts.tutup,
        parts.penyemprot,
        parts.cincin,
        parts.label,
        liquid,
    ]) {
        mesh.castShadow = true;
        mesh.receiveShadow = mesh !== liquid;
    }

    const bottle = { root, parts, liquid };
    setFill(bottle, 1);

    return bottle;
}
