import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import Field from '@/components/field';
import { Input } from '@/components/ui/input';
import { destinations } from '@/routes/checkout';

export type Destination = { label: string; token: string; served: boolean };

type Answer =
    | { state: 'idle' | 'loading' | 'failed' }
    | { state: 'done'; results: Destination[] };

/**
 * Pencarian kecamatan atau kota dengan pilihan di bawahnya. `token` dari server
 * yang dikirim balik, supaya tujuan tidak bisa diubah dari browser.
 */
export default function DestinationPicker({
    value,
    error,
    allowUnserved = false,
    onChange,
}: {
    value: Destination | null;
    error?: string;
    allowUnserved?: boolean;
    onChange: (destination: Destination | null) => void;
}) {
    const id = useId();
    const [text, setText] = useState(value?.label ?? '');
    const [answer, setAnswer] = useState<Answer>({ state: 'idle' });
    const [active, setActive] = useState(0);
    const [open, setOpen] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const box = useRef<HTMLDivElement>(null);
    const query = text.trim();

    useEffect(() => {
        if (!open || query.length < 3) {
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setAnswer({ state: 'loading' });

            try {
                const response = await fetch(
                    destinations.url({ query: { q: query } }),
                    {
                        signal: controller.signal,
                        headers: { Accept: 'application/json' },
                    },
                );

                if (!response.ok) {
                    throw new Error(String(response.status));
                }

                const { results } = await response.json();
                setActive(0);
                setAnswer({ state: 'done', results });
            } catch {
                if (!controller.signal.aborted) {
                    setAnswer({ state: 'failed' });
                }
            }
        }, 400);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, open, attempt]);

    const results = answer.state === 'done' ? answer.results : [];
    const showing = open && query.length >= 3 && answer.state !== 'idle';
    const choose = (destination: Destination) => {
        if (!destination.served && !allowUnserved) {
            return;
        }

        setText(destination.label);
        setOpen(false);
        onChange(destination);
    };

    return (
        <div
            ref={box}
            className="relative"
            onBlur={(event) => {
                if (!box.current?.contains(event.relatedTarget)) {
                    setOpen(false);
                }
            }}
        >
            <Field
                id={`${id}-tujuan`}
                label="Kecamatan atau kota"
                hint="Tulis minimal tiga huruf, lalu pilih dari daftar."
                error={error}
            >
                {(props) => (
                    <div className="relative">
                        <Input
                            {...props}
                            role="combobox"
                            aria-expanded={showing && results.length > 0}
                            aria-controls={`${id}-daftar`}
                            aria-autocomplete="list"
                            aria-activedescendant={
                                showing && results.length > 0
                                    ? `${id}-${active}`
                                    : undefined
                            }
                            autoComplete="off"
                            value={text}
                            onChange={({ target }) => {
                                setText(target.value);
                                setOpen(true);

                                if (value) {
                                    onChange(null);
                                }
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'Escape') {
                                    setOpen(false);
                                } else if (
                                    showing &&
                                    results.length > 0 &&
                                    ['ArrowDown', 'ArrowUp'].includes(event.key)
                                ) {
                                    event.preventDefault();
                                    const step =
                                        event.key === 'ArrowDown' ? 1 : -1;
                                    setActive(
                                        (active + step + results.length) %
                                            results.length,
                                    );
                                } else if (event.key === 'Enter' && showing) {
                                    event.preventDefault();

                                    if (results[active]) {
                                        choose(results[active]);
                                    }
                                }
                            }}
                            className="h-12 pr-11"
                        />
                        <Search
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 right-3.5 size-4.5 -translate-y-1/2"
                        />
                    </div>
                )}
            </Field>
            {showing && (
                <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-md border border-input bg-background shadow-lg">
                    {answer.state === 'loading' && (
                        <p role="status" className="px-4 py-3">
                            Mencari…
                        </p>
                    )}
                    {answer.state === 'failed' && (
                        <div role="alert" className="px-4 py-3">
                            <p>Pencarian alamat sedang tidak menjawab.</p>
                            <button
                                type="button"
                                onClick={() => setAttempt(attempt + 1)}
                                className="min-h-11 cursor-pointer font-medium underline underline-offset-4"
                            >
                                Coba lagi
                            </button>
                        </div>
                    )}
                    {answer.state === 'done' && results.length === 0 && (
                        <p role="status" className="px-4 py-3">
                            Tidak ada yang cocok. Coba tulis nama kecamatan atau
                            kode posnya.
                        </p>
                    )}
                    <ul
                        id={`${id}-daftar`}
                        role="listbox"
                        aria-label="Kecamatan atau kota"
                    >
                        {results.map((destination, index) => {
                            const blocked =
                                !destination.served && !allowUnserved;

                            return (
                                <li
                                    key={destination.label}
                                    id={`${id}-${index}`}
                                    role="option"
                                    aria-selected={index === active}
                                    aria-disabled={blocked || undefined}
                                    onMouseDown={(event) =>
                                        event.preventDefault()
                                    }
                                    onMouseMove={() => setActive(index)}
                                    onClick={() => choose(destination)}
                                    className={`min-h-11 px-4 py-2.5 ${index === active ? 'bg-muted' : ''} ${blocked ? 'text-muted-foreground' : 'cursor-pointer'}`}
                                >
                                    {destination.label}
                                    {blocked && (
                                        <span className="block text-sm">
                                            Belum bisa kami kirimi
                                        </span>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </div>
    );
}
