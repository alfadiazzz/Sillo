import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Group, MathUtils, Mesh } from 'three';
import type { Object3D } from 'three';
import ingredientsUrl from '../../../../docs/brand/3d/bahan.glb?url';
import type { Pose } from './film';
import type { Scent } from './types';

/** Tempat melayang di sekitar botol: letak, besar, dan kemiringan. */
const SPOTS = [
    { at: [-1.25, 2.55, 0.25], size: 1, tilt: [1.25, 0.2, 0.35] },
    { at: [1.2, 2.05, 0.35], size: 0.92, tilt: [1.35, -0.3, -0.5] },
    { at: [-1.1, 0.85, 0.55], size: 0.8, tilt: [1.1, 0.5, 0.9] },
    { at: [1.3, 0.75, 0.1], size: 0.86, tilt: [1.4, 0.1, 1.4] },
] as const;

/** Model yang aslinya kecil dibesarkan supaya terbaca di sebelah irisan jeruk. */
const GROW: Record<string, number> = {
    cedarwood: 1.9,
    'teh-hitam': 3,
    neroli: 1.35,
    'kayu-manis': 0.95,
};

type Cluster = { root: Group; items: Object3D[]; weight: number };

export default function Ingredients({
    pose,
    scents,
    current,
    getView,
}: {
    pose: Pose;
    scents: Scent[];
    /** Urutan parfum yang dipilih. */
    current: number;
    getView: () => { x: number; portrait: boolean };
}) {
    const { nodes } = useGLTF(ingredientsUrl, false, false);

    const clusters = useMemo<Cluster[]>(
        () =>
            scents.map((scent) => {
                const root = new Group();
                // Bahan yang belum punya model dilewati, tidak diganti bahan lain.
                const known = scent.ingredients.filter((name) => nodes[name]);
                const items = known.length
                    ? SPOTS.map((spot, index) => {
                          const name = known[index % known.length];
                          const item = nodes[name].clone();
                          item.position.set(0, 0, 0);
                          item.traverse((child) => {
                              child.castShadow = true;
                              child.receiveShadow = true;
                          });
                          const holder = new Group();
                          holder.add(item);
                          holder.rotation.set(
                              spot.tilt[0],
                              spot.tilt[1],
                              spot.tilt[2],
                          );
                          holder.userData.grow = GROW[name] ?? 1;
                          root.add(holder);

                          return holder;
                      })
                    : [];

                return { root, items, weight: 0 };
            }),
        [nodes, scents],
    );

    useEffect(
        () => () => {
            Object.values(nodes).forEach((node) => {
                if (node instanceof Mesh) {
                    node.geometry.dispose();
                    const list = Array.isArray(node.material)
                        ? node.material
                        : [node.material];
                    list.forEach((material) => {
                        material.map?.dispose();
                        material.dispose();
                    });
                }
            });
            useGLTF.clear(ingredientsUrl);
        },
        [nodes],
    );

    useFrame(({ clock, invalidate }, delta) => {
        const view = getView();
        const time = clock.elapsedTime;

        clusters.forEach((cluster, index) => {
            const target = index === current ? 1 : 0;
            cluster.weight = MathUtils.damp(
                cluster.weight,
                target,
                5,
                Math.min(delta, 0.05),
            );

            const amount = pose.scent * cluster.weight;
            cluster.root.visible = amount > 0.004;
            cluster.root.position.x = view.x;

            if (!cluster.root.visible) {
                return;
            }

            cluster.items.forEach((item, i) => {
                const { at, size } = SPOTS[i];
                const spread = 2.4 - 1.4 * amount;
                const side = view.portrait ? 0.82 : 1;
                item.position.set(
                    at[0] * side * spread,
                    at[1] + Math.sin(time * 0.7 + i * 1.9) * 0.06,
                    at[2],
                );
                item.rotation.z =
                    SPOTS[i].tilt[2] + Math.sin(time * 0.35 + i) * 0.12;
                item.scale.setScalar(
                    size *
                        item.userData.grow *
                        (view.portrait ? 0.62 : 0.9) *
                        amount,
                );
            });
        });

        if (pose.scent > 0) {
            invalidate();
        }
    });

    return clusters.map(({ root }, index) => (
        <primitive key={index} object={root} />
    ));
}
