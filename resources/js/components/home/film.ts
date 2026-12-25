import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FILM_SCREENS, HOLDS } from './steps';

/**
 * Keadaan adegan pada satu titik gulir. Hanya timeline di bawah yang boleh
 * mengubahnya, supaya gulir mundur selalu sama dengan gulir maju.
 */
export type Pose = {
    /** Nomor sudut pandang di layout.ts, 0 sampai 5. Pecahan berarti di antaranya. */
    view: number;
    /** Tiap bagian: 0 terpasang, 1 terurai. */
    tutup: number;
    penyemprot: number;
    cincin: number;
    label: number;
    /** 1 = semua bagian yang terurai sudah keluar dari layar. */
    away: number;
    /** Isi botol, 0 sampai 1. */
    fill: number;
    /** Perjalanan tetesan, 0 sampai 1. */
    pour: number;
    /** Kata SILLO di dinding. Hilang supaya nama bagian terbaca. */
    word: number;
    /** Geseran cahaya jendela, seperti waktu yang berjalan. */
    light: number;
    /** Botol 2 dan 5 ml: 0 di atas layar, 1 di lantai. */
    trio: number;
    /** Putaran botol saat labelnya berganti ke label parfum. */
    spin: number;
    /** Bahan parfum: 0 di luar, 1 melayang di sekitar botol. */
    scent: number;
};

export const createPose = (): Pose => ({
    view: 0,
    tutup: 0,
    penyemprot: 0,
    cincin: 0,
    label: 0,
    away: 0,
    fill: 1,
    pour: 0,
    word: 1,
    light: 0,
    trio: 0,
    spin: 0,
    scent: 0,
});

export type Film = {
    /** Menggulir halaman ke jeda diam satu langkah. */
    goTo: (step: number) => void;
    /** Langkah yang sedang tampil, mulai dari 0. */
    current: () => number;
    stop: () => void;
};

type FilmOptions = {
    section: HTMLElement;
    panels: HTMLElement[];
    names: HTMLElement[];
    pose: Pose;
    onChange: () => void;
};

/** Satu satuan waktu timeline sama dengan satu tinggi layar gulir. */
export function createFilm({
    section,
    panels,
    names,
    pose,
    onChange,
}: FilmOptions): Film {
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

    // Panel teks. Yang tidak tampil tetap bisa dicapai tombol Tab, lalu
    // halaman menggulir ke langkahnya.
    const show = (step: number, from: number, to: number | null) => {
        const panel = panels[step];
        gsap.set(panel, { opacity: 0, pointerEvents: 'none' });
        timeline
            .to(panel, { opacity: 1, duration: 0.14, ease: 'none' }, from)
            .set(panel, { pointerEvents: 'auto' }, from + 0.07);

        if (to !== null) {
            timeline
                .to(panel, { opacity: 0, duration: 0.14, ease: 'none' }, to)
                .set(panel, { pointerEvents: 'none' }, to + 0.07);
        }
    };

    // 1. Pembuka: diam sebentar.
    timeline
        .fromTo(
            panels[0],
            { opacity: 1 },
            {
                opacity: 0,
                duration: 0.3,
                ease: 'none',
                immediateRender: false,
            },
            0.25,
        )
        .set(panels[0], { pointerEvents: 'none' }, 0.45);

    // 2. Terurai.
    timeline
        .to(pose, { view: 1, light: 1, duration: 0.9 }, 0.3)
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
        .to(names, { autoAlpha: 0, duration: 0.12, ease: 'none' }, 2.02);

    // 3. Dituang: botol dikosongkan dulu, lalu diisi lagi.
    timeline
        .to(pose, { view: 2, duration: 0.5 }, 2.08)
        .to(pose, { away: 1, duration: 0.45, ease: 'power2.in' }, 2.08)
        .to(pose, { fill: 0, duration: 0.4 }, 2.12)
        .to(pose, { light: 2, duration: 1.1, ease: 'none' }, 2.1)
        .to(pose, { pour: 1, duration: 0.72, ease: 'none' }, 2.5)
        .to(pose, { fill: 1, duration: 0.6, ease: 'none' }, 2.6);
    show(2, 2.4, 3.42);

    // 4. Ditutup, urutannya kebalikan dari terurai.
    timeline
        .to(pose, { view: 3, light: 3, duration: 0.5 }, 3.4)
        .to(pose, { away: 0, duration: 0.35, ease: 'power2.out' }, 3.4)
        .to(pose, { penyemprot: 0, duration: 0.25 }, 3.68)
        .to(pose, { cincin: 0, duration: 0.2 }, 3.84)
        .to(pose, { tutup: 0, duration: 0.25 }, 3.94)
        .to(pose, { label: 0, duration: 0.25 }, 4.08);
    show(3, 3.75, 4.6);

    // 5. Pilih ukuran.
    timeline
        .to(pose, { view: 4, duration: 0.45 }, 4.58)
        .to(pose, { trio: 1, duration: 0.5, ease: 'power2.out' }, 4.68);
    show(4, 4.95, 5.6);

    // 6. Pilih wangi.
    timeline
        .to(pose, { trio: 0, duration: 0.35, ease: 'power2.in' }, 5.55)
        .to(pose, { view: 5, duration: 0.45 }, 5.62)
        .to(pose, { spin: 1, duration: 0.5 }, 5.68)
        .to(pose, { scent: 1, duration: 0.45, ease: 'power2.out' }, 5.8);
    show(5, 6.05, null);
    timeline.to({}, { duration: 0.01 }, FILM_SCREENS - 0.01);

    const trigger = timeline.scrollTrigger!;

    return {
        goTo: (step) =>
            window.scrollTo({
                top:
                    trigger.start +
                    (HOLDS[step] / FILM_SCREENS) *
                        (trigger.end - trigger.start),
                behavior: 'instant',
            }),
        current: () => {
            const time = trigger.progress * FILM_SCREENS;

            return HOLDS.reduce(
                (best, hold, step) =>
                    Math.abs(hold - time) < Math.abs(HOLDS[best] - time)
                        ? step
                        : best,
                0,
            );
        },
        stop: () => {
            trigger.kill();
            timeline.kill();
            gsap.set([...panels, ...names], { clearProps: 'all' });
        },
    };
}
