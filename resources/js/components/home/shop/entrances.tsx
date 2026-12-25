import { Link } from '@inertiajs/react';
import Panel from './panel';
import { catalog } from '@/routes';
import { show as quiz } from '@/routes/quiz';

const ENTRANCES = [
    {
        title: 'Bantu aku pilih',
        text: 'Jawab lima pertanyaan, dapat beberapa saran.',
        action: 'Mulai kuis',
        href: quiz.url(),
    },
    {
        title: 'Lihat semua koleksi',
        text: 'Parfum yang sedang ada di rak, dengan harganya.',
        action: 'Buka koleksi',
        href: catalog.url(),
    },
    {
        title: 'Sesuai budget',
        text: 'Tentukan batas harga, lihat yang masuk.',
        action: 'Atur budget',
        href: `${catalog.url()}#harga`,
    },
];

const rowClass =
    'grid gap-x-8 gap-y-1 border-t border-border py-6 md:grid-cols-[1.1fr_1fr_8rem] md:items-baseline md:py-9';

export default function Entrances() {
    return (
        <Panel>
            <div className="mx-auto w-full max-w-7xl px-5 py-20 md:px-12 md:py-32">
                <h2 className="text-4xl leading-tight md:text-6xl">
                    Mau mulai dari mana?
                </h2>
                <ul className="mt-10 border-b border-border md:mt-16">
                    {ENTRANCES.map(({ title, text, action, href }) => (
                        <li key={title}>
                            <Link href={href} className={`group ${rowClass}`}>
                                <span className="font-display text-2xl font-light md:text-4xl">
                                    {title}
                                </span>
                                <span className="text-lg text-muted-foreground">
                                    {text}
                                </span>
                                <span className="mt-2 font-medium underline underline-offset-4 group-hover:decoration-2 md:mt-0 md:text-right">
                                    {action}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </Panel>
    );
}
