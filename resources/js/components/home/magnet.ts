/** Warna header mengikuti bagian yang ada di belakangnya. */
export type Tone = 'krem' | 'rak' | 'gelap';

/** Kata Sillo raksasa di pembuka memudar di sekitar titik ini, dalam tinggi layar (lihat film.ts). */
const WORD_SCREENS = 0.62;
/** Jarak gulir adegan penutup, dalam tinggi layar. Sama dengan pengganjal di closing.tsx. */
const CLOSING_SCREENS = 2;
/** Seberapa jauh latar bagian yang masuk mendahului gulir. Di bawah 1 supaya tidak pernah melewati atas layar. */
const RISE = 0.7;
/** Gulir dianggap berhenti setelah diam selama ini. */
const IDLE = 110;
/** Bagian perjalanan yang harus dilewati sebelum halaman ditarik ke depan. */
const PULL: number = 0.08;
/** Penutup butuh gulir lebih jauh, supaya ajakan sebelumnya sempat terbaca. */
const CLOSING_PULL = 0.3;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Kemajuan adegan penutup: 0 saat tintanya mulai, 1 di ujung halaman. */
export const closingProgress = (closing: HTMLElement) =>
    clamp(
        -closing.getBoundingClientRect().top /
            (CLOSING_SCREENS * window.innerHeight),
    );

/** Titik henti yang menarik halaman, atau null kalau tidak sedang di antara dua bagian. */
export function pullTarget(
    y: number,
    gaps: readonly (readonly [from: number, to: number, pull: number])[],
    down: boolean,
): number | null {
    const gap = gaps.find(([from, to]) => y > from + 1 && y < to - 1);

    if (!gap) {
        return null;
    }

    const travelled = (y - gap[0]) / (gap[1] - gap[0]);

    return travelled > (down ? gap[2] : 1 - PULL) ? gap[1] : gap[0];
}

/** Membesarkan latar bagian yang masuk, mewarnai header, dan menarik gulir ke tepi bagian. */
export function watchHome(
    onTone: (tone: Tone, bigWord: boolean) => void,
): () => void {
    const panels = [...document.querySelectorAll<HTMLElement>('[data-latar]')];
    const closing = document.getElementById('penutup');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = new AbortController();
    let frame = 0;
    let pull = 0;
    let idle = 0;
    let held = false;
    let down = true;
    let last = window.scrollY;

    const paint = () => {
        frame = 0;
        const height = window.innerHeight;
        const tops = panels.map((panel) => panel.getBoundingClientRect().top);
        const end = closing && !calm.matches ? closingProgress(closing) : 0;
        let tone = 'gelap' as Tone;
        let bigWord = window.scrollY < height * WORD_SCREENS;

        panels.forEach((panel, index) => {
            const top = tops[index];
            const rise =
                calm.matches || top <= 0 || top >= height
                    ? 0
                    : RISE * (1 - top / height) * top;

            panel.style.setProperty('--naik', rise.toFixed(1));

            // Titik tengah header.
            if (top - rise <= 36) {
                tone = panel.dataset.latar as Tone;
            }
        });

        if (
            end > 0.5 ||
            (calm.matches &&
                closing &&
                closing.getBoundingClientRect().top <= 36)
        ) {
            tone = 'gelap';
            bigWord = true;
        }

        onTone(tone, bigWord);
    };

    const release = () => {
        cancelAnimationFrame(pull);
        pull = 0;
    };

    const settle = () => {
        if (held || calm.matches || (window.visualViewport?.scale ?? 1) > 1) {
            return;
        }

        const height = window.innerHeight;
        const from = window.scrollY;
        const gaps = panels.slice(1).map((panel) => {
            const top = panel.getBoundingClientRect().top + from;

            return [top - height, top, PULL] as const;
        });

        if (closing) {
            gaps.push([
                closing.getBoundingClientRect().top + from,
                document.documentElement.scrollHeight - height,
                CLOSING_PULL,
            ]);
        }

        const to = pullTarget(from, gaps, down);

        if (to === null) {
            return;
        }

        const duration = 420 + (480 * Math.abs(to - from)) / height;
        let start = 0;

        const step = (now: number) => {
            start ||= now;
            const t = Math.min(1, (now - start) / duration);
            window.scrollTo({
                top: from + (to - from) * ease(t),
                behavior: 'instant',
            });
            pull = t < 1 ? requestAnimationFrame(step) : 0;
        };
        pull = requestAnimationFrame(step);
    };

    const wait = () => {
        clearTimeout(idle);
        idle = window.setTimeout(settle, IDLE);
    };

    const options = { passive: true, signal: stop.signal };

    window.addEventListener(
        'scroll',
        () => {
            frame ||= requestAnimationFrame(paint);

            const now = window.scrollY;

            if (!pull) {
                if (now !== last) {
                    down = now > last;
                }

                wait();
            }

            last = now;
        },
        options,
    );
    window.addEventListener('resize', paint, options);

    // Gerakan pembeli selalu menang atas tarikan.
    const grab = (hold: boolean) => () => {
        release();
        held = hold;
        wait();
    };

    window.addEventListener('wheel', grab(false), options);
    window.addEventListener('keydown', grab(false), options);
    window.addEventListener('pointerdown', grab(true), options);
    window.addEventListener('touchstart', grab(true), options);

    for (const name of ['pointerup', 'touchend', 'touchcancel'] as const) {
        window.addEventListener(name, grab(false), options);
    }

    paint();

    return () => {
        stop.abort();
        release();
        cancelAnimationFrame(frame);
        clearTimeout(idle);
    };
}
