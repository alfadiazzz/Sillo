import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import type { RefObject } from 'react';
import {
    DoubleSide,
    FrontSide,
    MeshPhysicalMaterial,
    MeshStandardMaterial,
} from 'three';
import type { Group, Mesh, Texture } from 'three';
import bottleUrl from '../../../../docs/brand/3d/botol-sillo.glb?url';
import type { PartId } from './parts';

export type BottleParts = Record<PartId, Mesh>;

/**
 * Cairan tidak memakai transmission, karena benda seperti itu tidak terlihat
 * dari balik kaca. Kesan beningnya dibuat di sini: cahaya masuk dari kiri,
 * terkumpul jadi pita terang di sisi kanan, dan tepinya lebih pekat.
 */
function createLiquid(): MeshPhysicalMaterial {
    const material = new MeshPhysicalMaterial({
        color: '#2e1804',
        roughness: 0.1,
        clearcoat: 0.5,
        clearcoatRoughness: 0.08,
        envMapIntensity: 0.55,
        side: FrontSide,
    });

    material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            vec3 facing = normalize(vNormal);
            float band = exp(-pow((facing.x - 0.48) / 0.3, 2.0));
            float entry = exp(-pow((facing.x + 0.8) / 0.14, 2.0));
            float surface = smoothstep(0.5, 0.95, facing.y);
            float amount = clamp(0.1 + 0.8 * band + 0.22 * entry + 0.5 * surface, 0.0, 1.0);
            totalEmissiveRadiance += mix(vec3(0.20, 0.075, 0.004), vec3(1.05, 0.62, 0.13), amount);`,
        );
    };

    return material;
}

/** Tepi kaca dibuat lebih terang daripada bagian yang menghadap kamera. */
function addRim(
    material: MeshPhysicalMaterial,
    strength: number,
    solid: number,
) {
    material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);
            outgoingLight += vec3(0.80, 0.90, 0.84) * rim * ${strength.toFixed(2)};
            diffuseColor.a = clamp(diffuseColor.a + rim * ${solid.toFixed(2)}, 0.0, 1.0);
            #include <opaque_fragment>`,
        );
    };

    return material;
}

function createGlass(refractive: boolean): MeshPhysicalMaterial {
    if (!refractive) {
        // HP: kaca transparan biasa, tanpa membiaskan apa yang ada di belakangnya.
        return addRim(
            new MeshPhysicalMaterial({
                color: '#dfe9e2',
                roughness: 0.04,
                transparent: true,
                opacity: 0.1,
                envMapIntensity: 1.8,
                depthWrite: false,
                side: FrontSide,
            }),
            0.35,
            0.5,
        );
    }

    return addRim(
        new MeshPhysicalMaterial({
            color: '#ffffff',
            roughness: 0.02,
            transmission: 1,
            ior: 1.47,
            thickness: 0.12,
            attenuationColor: '#bcd2c4',
            attenuationDistance: 1.6,
            envMapIntensity: 1.6,
            side: FrontSide,
        }),
        0.3,
        0,
    );
}

export default function Bottle({
    groupRef,
    partsRef,
    refractive,
    label,
}: {
    groupRef: RefObject<Group | null>;
    partsRef: RefObject<BottleParts | null>;
    refractive: boolean;
    label: Texture;
}) {
    const { nodes } = useGLTF(bottleUrl, false, false);

    const bottle = useMemo(() => {
        const get = (name: string) => nodes[name].clone() as Mesh;
        const materials = {
            liquid: createLiquid(),
            glass: createGlass(refractive),
            gold: new MeshStandardMaterial({
                color: '#c6a15b',
                metalness: 1,
                roughness: 0.24,
                side: DoubleSide,
            }),
            cap: new MeshPhysicalMaterial({
                color: '#1d2f28',
                roughness: 0.32,
                clearcoat: 0.7,
                clearcoatRoughness: 0.15,
                side: DoubleSide,
            }),
            tube: new MeshStandardMaterial({
                color: '#d9d4c4',
                roughness: 0.3,
                side: DoubleSide,
            }),
            paper: new MeshStandardMaterial({
                map: label,
                color: '#b9b3a4',
                roughness: 0.75,
                side: DoubleSide,
            }),
        };
        const parts: BottleParts = {
            tutup: get('tutup'),
            penyemprot: get('penyemprot'),
            cincin: get('cincin'),
            kaca: get('kaca'),
            label: get('label'),
        };
        const liquid = get('cairan');

        parts.tutup.material = materials.cap;
        parts.penyemprot.material = materials.tube;
        parts.cincin.material = materials.gold;
        parts.kaca.material = materials.glass;
        parts.label.material = materials.paper;
        liquid.material = materials.liquid;
        liquid.morphTargetInfluences![0] = 1;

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

        return { parts, liquid, materials };
    }, [nodes, refractive, label]);

    useEffect(() => {
        partsRef.current = bottle.parts;

        return () => {
            partsRef.current = null;
            Object.values(bottle.materials).forEach((item) => item.dispose());
            [...Object.values(bottle.parts), bottle.liquid].forEach((mesh) =>
                mesh.geometry.dispose(),
            );
        };
    }, [bottle, partsRef]);

    return (
        <group ref={groupRef}>
            <primitive object={bottle.liquid} />
            {Object.entries(bottle.parts).map(([id, part]) => (
                <primitive key={id} object={part} />
            ))}
        </group>
    );
}

useGLTF.preload(bottleUrl, false, false);
export const releaseBottle = () => useGLTF.clear(bottleUrl);
