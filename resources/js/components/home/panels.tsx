import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { formatMl, formatRupiah } from '@/lib/format';
import { perfume as perfumePage } from '@/routes';
import type { Choice, Scent, SizeOption } from './types';

const titleClass =
    'text-[2.5rem] leading-[1.05] text-balance md:text-[min(4.5rem,8.5svh)]';
const middleTitleClass =
    'text-[2rem] leading-[1.1] text-balance md:text-[min(3.5rem,7.5svh)]';

/** Tombol pilihan. Yang terpilih berlatar gading dan bertanda centang, bukan hanya berbeda warna. */
function Option({
    selected,
    onSelect,
    children,
}: {
    selected: boolean;
    onSelect: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onSelect}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3.5 text-left leading-tight transition-colors md:px-4 ${
                selected
                    ? 'border-[#f4efe6] bg-[#f4efe6] font-medium text-foreground'
                    : 'border-[#f4efe6]/50 hover:border-[#f4efe6] hover:bg-[#f4efe6]/10'
            }`}
        >
            {selected && (
                <svg
                    aria-hidden="true"
                    viewBox="0 0 12 10"
                    className="w-3 shrink-0 fill-none stroke-current stroke-2"
                >
                    <path d="M1 5.5 4.2 8.5 11 1" />
                </svg>
            )}
            {children}
        </button>
    );
}

function Opening() {
    return (
        <>
            <h1 className={titleClass}>Kenali wanginya dulu.</h1>
            <p className="mt-3 text-lg md:mt-4 md:text-xl">
                Decant 2, 5, dan 10 ml dari botol asli.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                <a
                    href="#koleksi"
                    className="flex min-h-12 items-center rounded-md bg-emas px-6 font-medium text-foreground hover:bg-[#d4b170]"
                >
                    Pilih parfum
                </a>
                <a
                    href="#koleksi"
                    className="flex min-h-12 items-center underline underline-offset-4"
                >
                    Lewati ke koleksi
                </a>
            </div>
        </>
    );
}

function Sizes({
    sizes,
    choice,
    onChoose,
}: {
    sizes: SizeOption[];
    choice: Choice;
    onChoose: (choice: Partial<Choice>) => void;
}) {
    const current = sizes.find(({ size }) => size === choice.size) ?? sizes[0];

    return (
        <>
            <h2 className={middleTitleClass}>Pilih ukurannya.</h2>
            <div
                role="group"
                aria-label="Ukuran decant"
                className="mt-5 flex flex-wrap gap-2.5 md:mt-7"
            >
                {sizes.map(({ size }) => (
                    <Option
                        key={size}
                        selected={size === current.size}
                        onSelect={() => onChoose({ size })}
                    >
                        {formatMl(size)}
                    </Option>
                ))}
            </div>
            <div aria-live="polite" className="mt-5 text-lg md:text-xl">
                <p>
                    {current.price === null
                        ? `Harga ${formatMl(current.size)} belum diisi.`
                        : `${formatMl(current.size)} mulai ${formatRupiah(current.price)}`}
                </p>
                {current.usage && (
                    <p className="mt-1 text-base text-[#c9c6b9]">
                        {current.usage}
                    </p>
                )}
            </div>
        </>
    );
}

function Scents({
    scents,
    choice,
    onChoose,
}: {
    scents: Scent[];
    choice: Choice;
    onChoose: (choice: Partial<Choice>) => void;
}) {
    const current = scents.find(({ id }) => id === choice.scent) ?? scents[0];

    if (!current) {
        return (
            <>
                <h2 className={middleTitleClass}>Pilih wanginya.</h2>
                <p className="mt-3 text-lg md:text-xl">
                    Parfumnya masih disiapkan.
                </p>
            </>
        );
    }

    const notes = [
        ['Top', current.notes.top],
        ['Middle', current.notes.middle],
        ['Base', current.notes.base],
    ].filter(([, value]) => value);

    return (
        <>
            <div aria-live="polite">
                <h2 className="text-[1.75rem] leading-[1.1] text-balance md:text-[min(3.25rem,7svh)]">
                    {current.name}
                </h2>
                <p className="mt-1 md:text-lg">{current.brand}</p>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-sm leading-snug md:mt-5 md:gap-y-1.5 md:text-base">
                    {notes.map(([label, value]) => (
                        <div key={label} className="contents">
                            <dt className="text-[#c9c6b9]">{label}</dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
            <div
                role="group"
                aria-label="Parfum"
                className="mt-4 flex gap-2 max-md:-mx-5 max-md:overflow-x-auto max-md:px-5 max-md:py-1 md:mt-6 md:flex-wrap"
            >
                {scents.map(({ id, name }) => (
                    <div key={id} className="shrink-0">
                        <Option
                            selected={id === current.id}
                            onSelect={() => onChoose({ scent: id })}
                        >
                            {name}
                        </Option>
                    </div>
                ))}
            </div>
            <Link
                href={perfumePage(current.slug)}
                className="mt-3 inline-flex min-h-11 items-center rounded-md bg-emas px-5 font-medium text-foreground hover:bg-[#d4b170] md:mt-6 md:min-h-12 md:px-6"
            >
                Lihat parfum ini
            </Link>
        </>
    );
}

/** Isi teks tiap langkah. Langkah 2 berisi nama bagian, jadi ditangani adegannya. */
export default function PanelContent({
    step,
    sizes,
    scents,
    choice,
    onChoose,
}: {
    step: number;
    sizes: SizeOption[];
    scents: Scent[];
    choice: Choice;
    onChoose: (choice: Partial<Choice>) => void;
}) {
    switch (step) {
        case 0:
            return <Opening />;
        case 2:
            return (
                <h2 className={middleTitleClass}>
                    Dituang dari botol asli, satu per satu.
                </h2>
            );
        case 3:
            return (
                <h2 className={middleTitleClass}>
                    Ditutup, diberi label, siap kamu coba.
                </h2>
            );
        case 4:
            return <Sizes {...{ sizes, choice, onChoose }} />;
        case 5:
            return <Scents {...{ scents, choice, onChoose }} />;
        default:
            return null;
    }
}

/** Letak panel: sepertiga bawah di layar tegak, kolom kiri di layar mendatar. */
export const panelClass = (step: number) =>
    step === 0
        ? 'absolute inset-x-0 bottom-0 px-5 pb-[max(2rem,7svh)] md:px-12 md:pb-[9svh] lg:px-20'
        : 'absolute inset-x-0 bottom-0 px-5 pb-[max(1.25rem,4svh)] md:px-12 landscape:inset-y-0 landscape:right-auto landscape:flex landscape:w-[42%] landscape:flex-col landscape:items-start landscape:justify-center landscape:pt-16 landscape:pb-0 lg:landscape:pl-20 lg:landscape:w-[38%]';
