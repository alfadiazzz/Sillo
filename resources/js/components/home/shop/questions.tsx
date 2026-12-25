import Panel from './panel';

const QUESTIONS = [
    {
        question: 'Apa itu decant?',
        answer: 'Parfum asli yang dituang dari botol besarnya ke botol kecil. Sillo menuangnya dari botol milik sendiri, dan satu decant selalu berasal dari satu botol.',
    },
    {
        question: 'Bagaimana aku tahu parfumnya asli?',
        answer: 'Foto botol asli dan kode batch-nya ditampilkan di halaman tiap parfum, jadi kamu bisa memeriksanya sendiri. Sillo bukan penjual resmi merek mana pun.',
    },
    {
        question: 'Bagaimana menyimpan decant?',
        answer: 'Simpan di tempat yang sejuk dan lembap, jauh dari sinar matahari langsung.',
    },
    {
        question: 'Bagaimana pengirimannya?',
        answer: 'Ongkir dihitung saat checkout sesuai alamat dan kurir yang kamu pilih. Setelah dikirim, paketnya bisa kamu lacak.',
    },
    {
        question: 'Bisakah dikembalikan?',
        answer: 'Bisa, selama belum 7 hari sejak paket kamu terima dan kamu punya video saat membuka paketnya.',
    },
];

export default function Questions() {
    return (
        <Panel>
            <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-20 md:px-12 md:py-32 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
                <h2 className="text-4xl leading-tight md:text-6xl lg:max-w-xs">
                    Sebelum kamu memesan
                </h2>
                <div className="border-b border-border">
                    {QUESTIONS.map(({ question, answer }, index) => (
                        <details
                            key={question}
                            open={index === 0}
                            className="group border-t border-border"
                        >
                            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-medium md:text-xl [&::-webkit-details-marker]:hidden">
                                {question}
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 16 16"
                                    className="w-4 shrink-0 stroke-current stroke-[1.5]"
                                >
                                    <path d="M0 8h16" />
                                    <path
                                        d="M8 0v16"
                                        className="group-open:hidden"
                                    />
                                </svg>
                            </summary>
                            <p className="max-w-prose pb-7 text-lg text-muted-foreground">
                                {answer}
                            </p>
                        </details>
                    ))}
                </div>
            </div>
        </Panel>
    );
}
