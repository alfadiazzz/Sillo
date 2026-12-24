import type { Pose } from './film';

export const FOV = 30;
export const WALL_Z = -2.5;

/** Lebar kata SILLO di berkas logo, dari tepi "S" sampai tepi "o". */
export const WORD_UNITS = 211;
/** Tinggi huruf terbesar, yaitu "o" beserta garisnya. */
const WORD_RATIO = 58.2 / WORD_UNITS;
/** Jarak pusat kata ke tepi kiri "o". Botol berdiri di sini supaya kedua "l" tetap terlihat. */
const BOTTLE_OFFSET = 53 / WORD_UNITS;

const TAN = Math.tan((FOV / 2) * (Math.PI / 180));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Seberapa jauh tiap bagian bergerak saat terurai penuh. */
export const LIFT = { tutup: 2.1, penyemprot: 1.5, cincin: 0.55 };

export function arrange(aspect: number, pose: Pose) {
    const portrait = aspect < 1;
    // Layar mendatar yang sempit perlu kamera lebih jauh supaya kata tetap besar.
    const back = portrait ? 1 : Math.max(1, 1.5 / aspect);

    const open = portrait
        ? { y: 1.9, z: 13.5, look: 1 }
        : { y: 1.9, z: 9.5 * back, look: 1.6 };
    const apart = portrait
        ? { y: 2.9, z: 15.5, look: 1.9 }
        : { y: 2.9, z: 12.5 * back, look: 2.6 };

    const wallDistance = open.z - WALL_Z;
    const wallWidth = 2 * TAN * wallDistance * aspect;
    const wordWidth = Math.min(portrait ? 7 : 9.6, wallWidth * 0.93);
    const wordHeight = wordWidth * WORD_RATIO;
    const wordBottom = portrait ? 2.75 : 1;

    const bottleOpenX = wordWidth * BOTTLE_OFFSET * (open.z / wallDistance);

    return {
        camera: {
            y: mix(open.y, apart.y, pose.camera),
            z: mix(open.z, apart.z, pose.camera),
            look: mix(open.look, apart.look, pose.camera),
        },
        word: { width: wordWidth, y: wordBottom + wordHeight / 2 },
        bottleX: mix(bottleOpenX, 0, pose.camera),
        labelShift: portrait ? -1.05 : -1.35,
    };
}
