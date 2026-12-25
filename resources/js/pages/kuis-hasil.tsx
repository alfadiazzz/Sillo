import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { BottleTile } from '@/components/shop/bottle';
import {
    button,
    inlineLink,
    pageTitle,
    sectionTitle,
    textLink,
} from '@/components/shop/ui';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatRupiah } from '@/lib/format';
import { quizQuery } from '@/lib/quiz';
import type { QuizAnswers } from '@/lib/quiz';
import type { PerfumeCardData } from '@/lib/shop';
import { catalog, perfume as perfumePage } from '@/routes';
import { samples } from '@/routes/cart';
import { show as quiz } from '@/routes/quiz';

type Result = PerfumeCardData & {
    reason: string;
    price5: number | null;
    price2: number | null;
};

const COUNT = ['', 'Satu', 'Dua', 'Tiga'];
const PAIR = ['', 'Coba dulu', 'Coba keduanya', 'Coba ketiganya'];
const ADD = [
    '',
    'Masukkan keranjang',
    'Masukkan keduanya',
    'Masukkan ketiganya',
];

const title = 'Hasil kuis';

export default function QuizResult({
    results,
    answers,
}: {
    results: Result[];
    answers: QuizAnswers;
}) {
    const { errors } = usePage().props;
    const [adding, setAdding] = useState(false);
    const change = (langkah: number) =>
        quiz({ query: { ...quizQuery(answers), langkah } });

    if (results.length === 0) {
        return (
            <div className={`${SHOP_CONTAINER} pt-5 pb-24 md:pt-10 md:pb-44`}>
                <Head title={title}>
                    <meta name="robots" content="noindex" />
                </Head>
                <h1 className={pageTitle}>Belum ada yang cocok</h1>
                <p className="mt-4 max-w-xl md:text-xl">
                    Belum ada parfum di rak dengan aroma yang kamu suka, tanpa
                    aroma yang kamu hindari, dan masih masuk budgetmu.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-6">
                    {answers.hindari?.length ? (
                        <Link href={change(3)} className={button()}>
                            Ubah aroma yang dihindari
                        </Link>
                    ) : (
                        <Link
                            href={change(answers.budget ? 4 : 2)}
                            className={button()}
                        >
                            Ubah jawaban
                        </Link>
                    )}
                    <Link href={catalog()} className={textLink}>
                        Lihat semua koleksi
                    </Link>
                </div>
            </div>
        );
    }

    const small = results.filter(({ price2 }) => price2 !== null);

    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-16 md:pt-10 md:pb-28`}>
            <Head title={title}>
                <meta name="robots" content="noindex" />
            </Head>
            <h1 className={pageTitle}>
                {COUNT[results.length]} yang paling cocok untukmu
            </h1>
            <p className="mt-4 max-w-160 md:text-lg">
                Dari jawabanmu dan parfum yang sedang ada di rak.{' '}
                <Link href={change(0)} className={inlineLink}>
                    Ubah jawaban
                </Link>
            </p>
            <ul className="mt-7 md:mt-12">
                {results.map((result) => (
                    <li
                        key={result.id}
                        className="flex gap-4 border-t py-5 md:items-center md:gap-8 md:py-7"
                    >
                        <BottleTile
                            name={result.name}
                            brand={result.brand}
                            color={result.color}
                            empty={false}
                            className="w-24 shrink-0 self-start md:w-36"
                        />
                        <div className="flex-1 lg:grid lg:grid-cols-[16.25rem_1fr_12rem] lg:items-center lg:gap-8">
                            <div>
                                <h2 className="text-2xl leading-[1.15] md:text-[2.125rem]">
                                    {result.name}
                                </h2>
                                <p className="text-muted-foreground">
                                    {result.brand}
                                </p>
                            </div>
                            <p className="mt-2 max-w-105 text-[0.9375rem] md:text-lg lg:mt-0">
                                {result.reason}
                            </p>
                            <div className="mt-2.5 lg:mt-0 lg:text-right">
                                <p className="font-medium">
                                    {result.price5 !== null
                                        ? `5 ml ${formatRupiah(result.price5)}`
                                        : `Mulai ${formatRupiah(result.price ?? 0)}`}
                                </p>
                                <Link
                                    href={perfumePage(result.slug)}
                                    aria-label={`Lihat ${result.name}`}
                                    className={textLink}
                                >
                                    Lihat parfum
                                </Link>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
            {small.length > 0 && (
                <div className="mt-3 rounded-md bg-muted px-5 py-5.5 md:flex md:items-center md:justify-between md:gap-8 md:px-9 md:py-8">
                    <div>
                        <h2 className={sectionTitle}>
                            {PAIR[small.length]} dalam 2 ml
                        </h2>
                        <p className="mt-1.5">
                            {small.length} decant kecil,{' '}
                            {formatRupiah(
                                small.reduce(
                                    (sum, { price2 }) => sum + (price2 ?? 0),
                                    0,
                                ),
                            )}
                            . Tentukan favoritmu di rumah.
                        </p>
                        {errors.cart && (
                            <p role="alert" className="mt-2 text-destructive">
                                {errors.cart}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        disabled={adding}
                        onClick={() =>
                            router.post(
                                samples(),
                                { perfumes: small.map(({ id }) => id) },
                                {
                                    onStart: () => setAdding(true),
                                    onFinish: () => setAdding(false),
                                },
                            )
                        }
                        className={button('dark', 'mt-4.5 md:mt-0')}
                    >
                        {ADD[small.length]}
                    </button>
                </div>
            )}
        </div>
    );
}
