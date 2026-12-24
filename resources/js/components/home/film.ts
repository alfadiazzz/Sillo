import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Keadaan adegan pada satu titik gulir. Semua nilai 0 sampai 1, dan hanya
 * timeline di bawah yang boleh mengubahnya.
 */
export type Pose = {
    /** 0 = kamera pembuka, 1 = kamera langkah terurai. */
    camera: number;
    tutup: number;
    penyemprot: number;
    cincin: number;
    label: number;
    /** Kata SILLO di dinding: 1 terlihat, 0 hilang supaya nama bagian terbaca. */
    word: number;
    /** Geseran cahaya jendela. */
    light: number;
};

export const createPose = (): Pose => ({
    camera: 0,
    tutup: 0,
    penyemprot: 0,
    cincin: 0,
    label: 0,
    word: 1,
    light: 0,
});

type FilmOptions = {
    section: HTMLElement;
    intro: HTMLElement;
    names: HTMLElement[];
    pose: Pose;
    onChange: () => void;
};

/** Satu satuan waktu timeline sama dengan satu tinggi layar gulir. */
export function createFilm({
    section,
    intro,
    names,
    pose,
    onChange,
}: FilmOptions): () => void {
    gsap.registerPlugin(ScrollTrigger);

    const timeline = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        onUpdate: onChange,
        scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.6,
        },
    });

    // Langkah 1 diam sampai 0,3, lalu berpindah ke langkah 2.
    timeline
        .fromTo(
            intro,
            { autoAlpha: 1 },
            {
                autoAlpha: 0,
                duration: 0.3,
                ease: 'none',
                immediateRender: false,
            },
            0.25,
        )
        .to(pose, { camera: 1, light: 1, duration: 0.9 }, 0.3)
        .to(pose, { word: 0, duration: 0.45, ease: 'none' }, 0.4)
        .to(pose, { tutup: 1, duration: 0.75 }, 0.45)
        .to(pose, { penyemprot: 1, duration: 0.7 }, 0.55)
        .to(pose, { cincin: 1, duration: 0.6 }, 0.65)
        .to(pose, { label: 1, duration: 0.6 }, 0.7)
        .fromTo(
            names,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.12, stagger: 0.1, ease: 'none' },
            1.15,
        )
        // Jeda diam langkah 2.
        .to({}, { duration: 0.33 });

    return () => {
        timeline.scrollTrigger?.kill();
        timeline.kill();
    };
}
