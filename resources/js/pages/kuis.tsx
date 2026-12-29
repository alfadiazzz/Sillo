import Seo from '@/components/seo';
import { Link, router } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Logo from '@/components/logo';
import { button } from '@/components/shop/ui';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatRupiah } from '@/lib/format';
import { quizQuery } from '@/lib/quiz';
import type { QuizAnswers } from '@/lib/quiz';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import { result } from '@/routes/quiz';

type Option = { value: string; label: string };

const EXAMPLES: Record<string, string> = {
    segar: 'Jeruk, laut, daun',
    buah: 'Ceri, apel, leci',
    bunga: 'Mawar, melati',
    manis: 'Vanila, karamel',
    rempah: 'Kayu manis, saffron',
    kayu: 'Sandalwood, rosemary',
};
const NONE = '';
const lightLink =
    'inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4 hover:decoration-2';

export default function Quiz({
    options,
    answers,
    step: firstStep,
}: {
    options: {
        untuk: Option[];
        suasana: Option[];
        aroma: Option[];
        budget: number[];
    };
    answers: QuizAnswers;
    step: number;
}) {
    const answered = Boolean(answers.untuk);
    const [step, setStep] = useState(answered ? firstStep : 0);
    const [picked, setPicked] = useState<string[][]>([
        answers.untuk ? [answers.untuk] : [],
        answers.suasana ? [answers.suasana] : [],
        answers.suka ?? [],
        answers.hindari ?? (answered ? [NONE] : []),
        answered ? [String(answers.budget ?? NONE)] : [],
    ]);
    const [missing, setMissing] = useState(false);
    const [sending, setSending] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);
    const moved = useRef(false);

    useEffect(() => {
        if (moved.current) {
            window.scrollTo(0, 0);
            heading.current?.focus();
        }
    }, [step]);

    const questions = [
        {
            title: 'Mau dipakai untuk apa?',
            hint: 'Pilih satu.',
            options: options.untuk,
        },
        {
            title: 'Suasananya seperti apa?',
            hint: 'Pilih satu.',
            options: options.suasana,
        },
        {
            title: 'Aroma apa yang kamu suka?',
            hint: 'Boleh lebih dari satu.',
            options: options.aroma,
            many: true,
        },
        {
            title: 'Aroma apa yang mau kamu hindari?',
            hint: 'Boleh lebih dari satu. Parfum dengan aroma ini tidak akan disarankan.',
            // Yang sudah dipilih sebagai kesukaan tidak ditanyakan lagi.
            options: [
                ...options.aroma.filter(
                    ({ value }) => !picked[2].includes(value),
                ),
                { value: NONE, label: 'Tidak ada' },
            ],
            many: true,
        },
        {
            title: 'Budget untuk satu decant 5 ml?',
            hint: 'Pilih satu.',
            options: [
                ...options.budget.map((amount) => ({
                    value: String(amount),
                    label: `Sampai ${formatRupiah(amount)}`,
                })),
                { value: NONE, label: 'Bebas' },
            ],
        },
    ];
    const question = questions[step];
    const chosen = picked[step].filter((value) =>
        question.options.some((option) => option.value === value),
    );

    const choose = (value: string, on: boolean) => {
        const next = !question.many
            ? [value]
            : !on
              ? chosen.filter((item) => item !== value)
              : value === NONE
                ? [NONE]
                : [...chosen.filter((item) => item !== NONE), value];

        setMissing(false);
        setPicked(picked.map((item, i) => (i === step ? next : item)));
    };
    const go = (to: number) => {
        moved.current = true;
        setMissing(false);
        setStep(to);
    };
    const next = () => {
        if (chosen.length === 0) {
            setMissing(true);
        } else if (step < questions.length - 1) {
            go(step + 1);
        } else {
            const [untuk, suasana, suka, hindari, budget] = picked;

            router.get(
                result({
                    query: quizQuery({
                        untuk: untuk[0],
                        suasana: suasana[0],
                        suka,
                        hindari: hindari.filter(
                            (value) => value !== NONE && !suka.includes(value),
                        ),
                        budget: budget[0],
                    }),
                }),
                {},
                {
                    onStart: () => setSending(true),
                    onFinish: () => setSending(false),
                },
            );
        }
    };

    return (
        <div className="relative flex min-h-svh flex-col bg-[#1f2925] text-[#ede6d6] md:bg-foreground">
            <Seo
                title="Bantu aku pilih"
                description="Jawab lima pertanyaan, lalu dapat saran parfum dari koleksi yang sedang ada."
            />
            <img
                src="/images/halaman/kuis.webp"
                alt=""
                className="absolute inset-0 hidden size-full object-cover md:block"
            />
            <header
                className={`${SHOP_CONTAINER} relative flex items-center justify-between py-1.5 md:py-5`}
            >
                <Link href={home()} aria-label="Sillo, ke beranda">
                    <Logo on="dark" className="w-20 md:w-28" />
                </Link>
                <Link href={home()} className={lightLink}>
                    Tutup kuis
                </Link>
            </header>
            <main className="relative flex-1">
                <form
                    className={`${SHOP_CONTAINER} grid gap-x-20 gap-y-6 pt-5 max-md:min-h-[calc(100svh-4rem)] max-md:grid-rows-[auto_1fr_auto] md:grid-cols-2 md:pt-16 md:pb-20 lg:grid-cols-[32.5rem_1fr]`}
                    onSubmit={(event) => {
                        event.preventDefault();
                        next();
                    }}
                >
                    <div>
                        <p className="text-[#c9c6b9]">
                            Pertanyaan {step + 1} dari {questions.length}
                        </p>
                        <h1
                            ref={heading}
                            id="pertanyaan"
                            tabIndex={-1}
                            className="mt-3 text-4xl leading-[1.08] text-balance outline-none md:text-[4rem]"
                        >
                            {question.title}
                        </h1>
                        <p
                            id="petunjuk"
                            className="mt-3 text-[#c9c6b9] md:text-lg"
                        >
                            {question.hint}
                        </p>
                    </div>
                    <div
                        role={question.many ? 'group' : 'radiogroup'}
                        aria-labelledby="pertanyaan"
                        aria-describedby={missing ? 'kurang' : 'petunjuk'}
                        className={cn(
                            'grid content-start gap-2.5 md:row-span-2 md:gap-3',
                            question.options.length > 4 && 'lg:grid-cols-2',
                        )}
                    >
                        {question.options.map(({ value, label }) => {
                            const on = chosen.includes(value);
                            const detail = question.many
                                ? value === NONE
                                    ? 'Semua boleh disarankan'
                                    : EXAMPLES[value]
                                : undefined;

                            return (
                                <label
                                    key={`${step}-${value}`}
                                    className={cn(
                                        'flex min-h-15 cursor-pointer items-center gap-4 rounded-md border px-4 py-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-[#ede6d6] md:min-h-19 md:px-5.5 md:py-2.5',
                                        on
                                            ? 'border-background bg-background text-foreground'
                                            : 'border-[#f4efe6]/40 hover:border-[#f4efe6]',
                                    )}
                                >
                                    <input
                                        type={
                                            question.many ? 'checkbox' : 'radio'
                                        }
                                        name={`jawaban-${step}`}
                                        checked={on}
                                        onChange={(event) =>
                                            choose(value, event.target.checked)
                                        }
                                        className="sr-only"
                                    />
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            'flex size-5.5 shrink-0 items-center justify-center border',
                                            question.many
                                                ? 'rounded-[3px]'
                                                : 'rounded-full',
                                            on
                                                ? 'border-foreground'
                                                : 'border-[#c9c6b9]',
                                            on &&
                                                !question.many &&
                                                'border-[7px]',
                                        )}
                                    >
                                        {on && question.many && (
                                            <Check className="size-4" />
                                        )}
                                    </span>
                                    <span>
                                        <span className="block text-[1.0625rem] leading-snug font-medium md:text-xl">
                                            {label}
                                        </span>
                                        {detail && (
                                            <span
                                                className={cn(
                                                    'text-[0.9375rem]',
                                                    on
                                                        ? 'text-muted-foreground'
                                                        : 'text-[#c9c6b9]',
                                                )}
                                            >
                                                {detail}
                                            </span>
                                        )}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                    <div className="max-md:sticky max-md:bottom-0 max-md:-mx-5 max-md:bg-[#1f2925] max-md:px-5 max-md:py-3 md:mt-5">
                        {missing && (
                            <p id="kurang" role="alert" className="mb-3">
                                Pilih salah satu dulu untuk melanjutkan.
                            </p>
                        )}
                        <div className="flex items-center gap-6">
                            {step > 0 && (
                                <button
                                    type="button"
                                    onClick={() => go(step - 1)}
                                    className={lightLink}
                                >
                                    Kembali
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={sending}
                                className={button(
                                    'gold',
                                    'max-md:flex-1 md:w-50',
                                )}
                            >
                                {step === questions.length - 1
                                    ? 'Lihat hasilnya'
                                    : 'Lanjut'}
                            </button>
                        </div>
                    </div>
                </form>
            </main>
        </div>
    );
}
