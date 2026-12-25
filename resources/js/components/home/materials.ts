import {
    Color,
    DoubleSide,
    FrontSide,
    MeshPhysicalMaterial,
    MeshStandardMaterial,
} from 'three';
import type { Texture } from 'three';

/** Emas bawaan, dipakai sebelum pembeli memilih wangi. */
export const GOLD = '#c98f34';

export type LiquidMaterial = MeshPhysicalMaterial & {
    /** Warna terang cairan. Bagian pekatnya dihitung dari warna ini. */
    userData: { tint: { value: Color } };
};

/**
 * Cairan tidak memakai transmission, karena benda seperti itu tidak terlihat
 * dari balik kaca. Kesan beningnya dibuat di sini: cahaya masuk dari kiri,
 * terkumpul jadi pita terang di sisi kanan, dan tepinya lebih pekat.
 */
export function createLiquid(): LiquidMaterial {
    const material = new MeshPhysicalMaterial({
        color: '#2e1804',
        roughness: 0.1,
        clearcoat: 0.5,
        clearcoatRoughness: 0.08,
        envMapIntensity: 0.55,
        side: FrontSide,
    }) as LiquidMaterial;

    material.userData.tint = { value: new Color(GOLD) };
    material.onBeforeCompile = (shader) => {
        shader.uniforms.tint = material.userData.tint;
        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                '#include <common>\nuniform vec3 tint;',
            )
            .replace(
                '#include <emissivemap_fragment>',
                `#include <emissivemap_fragment>
                vec3 facing = normalize(vNormal);
                float band = exp(-pow((facing.x - 0.48) / 0.3, 2.0));
                float entry = exp(-pow((facing.x + 0.8) / 0.14, 2.0));
                float surface = smoothstep(0.5, 0.95, facing.y);
                float amount = clamp(0.1 + 0.8 * band + 0.22 * entry + 0.5 * surface, 0.0, 1.0);
                totalEmissiveRadiance += mix(tint * tint * vec3(0.36, 0.28, 0.12), tint * 1.8 + 0.02, amount);`,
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

export const createPaper = (map: Texture) =>
    new MeshStandardMaterial({
        map,
        color: '#b9b3a4',
        roughness: 0.75,
        side: DoubleSide,
    });

/** Material yang sama untuk semua botol di adegan. */
export function createShared(refractive: boolean, label: Texture) {
    return {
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
        paper: createPaper(label),
        liquid: createLiquid(),
    };
}

export type SharedMaterials = ReturnType<typeof createShared>;
