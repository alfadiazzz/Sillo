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

/** Tepi atas kata SILLO paling tinggi di layar tegak, supaya tidak menabrak menu. */
const WORD_TOP = 4.15;

/** Seberapa jauh tiap bagian bergerak saat terurai penuh. */
export const LIFT = { tutup: 2.1, penyemprot: 1.5, cincin: 0.55, away: 3.6 };

/** Besar botol mengikuti volumenya, jadi 10 ml memang berisi lima kali 2 ml. */
export const BOTTLE_SCALE = { 20: 0.585, 50: 0.794, 100: 1 } as const;

type View = {
    y: number;
    z: number;
    /** Tinggi titik yang dilihat kamera. */
    look: number;
    /** Letak botol utama dari kiri ke kanan. */
    bottle: number;
};

const PORTRAIT: Omit<View, 'bottle'>[] = [
    { y: 1.9, z: 13.5, look: 1 },
    { y: 2.9, z: 15.5, look: 1.9 },
    { y: 2.2, z: 12, look: 0.9 },
    { y: 1.9, z: 12, look: 0.6 },
    { y: 1.9, z: 13.5, look: 0.35 },
    { y: 1.8, z: 14.6, look: 0 },
];

const LANDSCAPE: Omit<View, 'bottle'>[] = [
    { y: 1.9, z: 9.5, look: 1.6 },
    { y: 2.9, z: 12.5, look: 2.6 },
    { y: 2.4, z: 9, look: 1.9 },
    { y: 1.9, z: 9, look: 1.55 },
    { y: 1.9, z: 10, look: 1.45 },
    { y: 1.8, z: 9.5, look: 1.55 },
];

export function arrange(aspect: number, pose: Pose) {
    const portrait = aspect < 1;
    // Layar mendatar yang sempit perlu kamera lebih jauh supaya tidak ada yang terpotong.
    const back = portrait ? 1 : Math.max(1, 1.6 / aspect);
    const base = portrait ? PORTRAIT : LANDSCAPE;

    const wallDistance = base[0].z * back - WALL_Z;
    const wallWidth = 2 * TAN * wallDistance * aspect;
    const wordWidth = Math.min(portrait ? 7 : 9.6, wallWidth * 0.93);
    const wordHeight = wordWidth * WORD_RATIO;
    const wordBottom = portrait ? Math.min(2.75, WORD_TOP - wordHeight) : 1;

    const trio = portrait ? [-1.1, -0.12, 1.02] : [0.55, 1.65, 2.95];
    const bottles = [
        wordWidth * BOTTLE_OFFSET * ((base[0].z * back) / wallDistance),
        0,
        portrait ? 0 : 1,
        portrait ? 0 : 1,
        trio[2],
        portrait ? 0 : 1.5,
    ];

    const from = Math.min(Math.floor(pose.view), base.length - 1);
    const to = Math.min(from + 1, base.length - 1);
    const t = pose.view - from;

    return {
        portrait,
        camera: {
            y: mix(base[from].y, base[to].y, t),
            z: mix(base[from].z, base[to].z, t) * back,
            look: mix(base[from].look, base[to].look, t),
        },
        word: { width: wordWidth, y: wordBottom + wordHeight / 2 },
        bottleX: mix(bottles[from], bottles[to], t),
        trio,
        labelShift: portrait ? -1.05 : -1.35,
    };
}
