import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { AdminTitle, Select } from '@/components/admin/ui';
import Field from '@/components/field';
import { button } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { formatMl } from '@/lib/format';
import { cn } from '@/lib/utils';
import { labels as labelsRoute } from '@/routes/admin';
import icon from '../../../../docs/brand/svg/sillo-ikon-untuk-latar-terang.svg';

type Label = { id: number; name: string; size: number; date: string };

const day = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeZone: 'Asia/Jakarta',
});

export default function Labels({
    labels,
    number,
}: {
    labels: Label[];
    number: string;
}) {
    const [one, setOne] = useState(number !== '');
    const [text, setText] = useState(number);
    const [paper, setPaper] = useState<'stiker' | 'a4'>('stiker');

    return (
        <>
            <Head title="Label">
                <style>
                    {paper === 'stiker'
                        ? '@page { size: 50mm 30mm; margin: 0 }'
                        : '@page { size: A4; margin: 10mm }'}
                </style>
            </Head>
            <AdminTitle title="Label" sub="Lihat dulu sebelum mencetak." />
            <div className="grid items-start gap-x-16 gap-y-7 lg:grid-cols-[1fr_17.5rem] print:block">
                {labels.length === 0 ? (
                    <p className="rounded-md bg-muted p-6 print:hidden">
                        {number
                            ? `Tidak ada label untuk pesanan ${number}. Periksa nomornya, atau pastikan sudah dibayar.`
                            : 'Belum ada decant yang perlu dilabeli hari ini.'}
                    </p>
                ) : (
                    <ul
                        className={cn(
                            'flex flex-wrap gap-3 border bg-white p-4 md:p-9 print:border-0 print:p-0',
                            paper === 'stiker' ? 'print:block' : 'print:gap-0',
                        )}
                    >
                        {labels.map((label) => (
                            <li
                                key={label.id}
                                className={cn(
                                    'flex h-[30mm] w-[50mm] flex-col justify-between overflow-hidden border border-dashed border-input p-[2.5mm] text-black',
                                    paper === 'stiker' &&
                                        'print:break-after-page print:border-0 print:last:break-after-auto',
                                )}
                            >
                                <div className="flex items-start justify-between">
                                    <img
                                        src={icon}
                                        alt="Sillo"
                                        className="h-[7mm] w-auto"
                                    />
                                    <span className="font-display text-[12pt] leading-none">
                                        {formatMl(label.size)}
                                    </span>
                                </div>
                                <div>
                                    <p className="line-clamp-2 font-display text-[11pt] leading-[1.1]">
                                        {label.name}
                                    </p>
                                    <p className="mt-[1mm] text-[6.5pt] leading-tight">
                                        Dituang{' '}
                                        {day.format(new Date(label.date))}
                                        <br />
                                        di-decant oleh Sillo
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
                <div className="print:hidden">
                    <fieldset>
                        <legend className="font-medium">Yang dicetak</legend>
                        <Choice
                            checked={!one}
                            onChange={() => {
                                setOne(false);
                                router.get(labelsRoute());
                            }}
                        >
                            Decant hari ini
                        </Choice>
                        <Choice checked={one} onChange={() => setOne(true)}>
                            Satu pesanan saja
                        </Choice>
                    </fieldset>
                    {one && (
                        <form
                            className="mt-2 flex items-end gap-2.5"
                            onSubmit={(event) => {
                                event.preventDefault();
                                router.get(
                                    labelsRoute({ query: { pesanan: text } }),
                                );
                            }}
                        >
                            <Field id="pesanan" label="Nomor pesanan">
                                {(props) => (
                                    <Input
                                        {...props}
                                        required
                                        className="h-12"
                                        value={text}
                                        onChange={(event) =>
                                            setText(event.target.value)
                                        }
                                    />
                                )}
                            </Field>
                            <button type="submit" className={button('line')}>
                                Cari
                            </button>
                        </form>
                    )}
                    <Field id="kertas" label="Ukuran kertas" className="mt-4.5">
                        {(props) => (
                            <Select
                                {...props}
                                value={paper}
                                onChange={(event) =>
                                    setPaper(
                                        event.target.value as 'stiker' | 'a4',
                                    )
                                }
                            >
                                <option value="stiker">
                                    Stiker 50 x 30 mm
                                </option>
                                <option value="a4">A4, digunting</option>
                            </Select>
                        )}
                    </Field>
                    <button
                        type="button"
                        disabled={labels.length === 0}
                        onClick={() => window.print()}
                        className={button('dark', 'mt-5 w-full')}
                    >
                        Cetak {labels.length} label
                    </button>
                </div>
            </div>
        </>
    );
}

function Choice({
    checked,
    onChange,
    children,
}: {
    checked: boolean;
    onChange: () => void;
    children: string;
}) {
    return (
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
                type="radio"
                name="cakupan"
                checked={checked}
                onChange={onChange}
                className="size-5 accent-primary"
            />
            {children}
        </label>
    );
}

Labels.layout = { breadcrumbs: [{ title: 'Label', href: labelsRoute() }] };
