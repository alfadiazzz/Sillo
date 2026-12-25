import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { AdminTitle } from '@/components/admin/ui';
import Field from '@/components/field';
import { button } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import { csv, index } from '@/routes/admin/reports';

type Row = {
    name: string;
    sold: number;
    sales: number;
    cost: number;
    fee: number;
    profit: number;
};

const money = (amount: number) =>
    amount < 0 ? `-${formatRupiah(-amount)}` : formatRupiah(amount);

const longDay = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeZone: 'UTC',
});

/** Hari pertama dan terakhir satu bulan, dihitung dari bulan ini menurut WIB. */
function month(offset: number): { dari: string; sampai: string } {
    const today = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
    }).format(new Date());
    const [year, now] = today.split('-').map(Number);
    const iso = (date: Date) => date.toISOString().slice(0, 10);

    return {
        dari: iso(new Date(Date.UTC(year, now - 1 + offset, 1))),
        sampai:
            offset === 0
                ? today
                : iso(new Date(Date.UTC(year, now + offset, 0))),
    };
}

export default function Report({
    rows,
    from,
    to,
}: {
    rows: Row[];
    from: string;
    to: string;
}) {
    const total = (key: 'sold' | 'sales' | 'cost' | 'fee' | 'profit') =>
        rows.reduce((sum, row) => sum + row[key], 0);
    const presets = [
        ['Bulan ini', month(0)],
        ['Bulan lalu', month(-1)],
    ] as const;
    const active = presets.find(
        ([, range]) => range.dari === from && range.sampai === to,
    )?.[0];
    const [picking, setPicking] = useState(active === undefined);
    const [range, setRange] = useState({ dari: from, sampai: to });
    const profit = total('profit');
    const date = (day: string) => longDay.format(new Date(day));

    return (
        <>
            <Head title="Laporan" />
            <AdminTitle
                title="Laporan"
                sub={`${date(from)} sampai ${date(to)}`}
            >
                {rows.length > 0 && (
                    <a
                        href={csv.url({ query: { dari: from, sampai: to } })}
                        className={button('line')}
                    >
                        Unduh CSV
                    </a>
                )}
            </AdminTitle>
            <div className="mb-7 flex flex-wrap gap-2.5">
                {presets.map(([title, preset]) => (
                    <Link
                        key={title}
                        href={index({ query: preset })}
                        aria-current={
                            active === title && !picking ? 'true' : undefined
                        }
                        className={button(
                            active === title && !picking ? 'dark' : 'line',
                        )}
                    >
                        {title}
                    </Link>
                ))}
                <button
                    type="button"
                    aria-expanded={picking}
                    onClick={() => setPicking(true)}
                    className={button(picking ? 'dark' : 'line')}
                >
                    Pilih tanggal
                </button>
            </div>
            {picking && (
                <form
                    className="mb-7 flex flex-wrap items-end gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        router.get(index({ query: range }));
                    }}
                >
                    {(['dari', 'sampai'] as const).map((key) => (
                        <Field
                            key={key}
                            id={key}
                            label={key === 'dari' ? 'Dari' : 'Sampai'}
                        >
                            {(props) => (
                                <Input
                                    {...props}
                                    type="date"
                                    required
                                    min={
                                        key === 'sampai'
                                            ? range.dari
                                            : undefined
                                    }
                                    className="h-12"
                                    value={range[key]}
                                    onChange={(event) =>
                                        setRange({
                                            ...range,
                                            [key]: event.target.value,
                                        })
                                    }
                                />
                            )}
                        </Field>
                    ))}
                    <button type="submit" className={button()}>
                        Tampilkan
                    </button>
                </form>
            )}
            {rows.length === 0 ? (
                <p className="rounded-md bg-muted p-6">
                    Belum ada pesanan yang dibayar di periode ini.
                </p>
            ) : (
                <>
                    <p className="max-w-3xl font-display text-[2rem] leading-[1.15] font-light md:text-[2.75rem]">
                        {total('sold')} decant terjual,{' '}
                        {profit < 0 ? 'rugi' : 'untung'}{' '}
                        {formatRupiah(Math.abs(profit))}.
                    </p>
                    <p className="mt-2.5">
                        Penjualan {formatRupiah(total('sales'))}, modal{' '}
                        {formatRupiah(total('cost'))}, biaya pembayaran{' '}
                        {formatRupiah(total('fee'))}. Ongkir tidak dihitung.
                    </p>
                    <table className="mt-8 w-full max-lg:block [&_td]:py-4 max-lg:[&_td]:py-0 [&_th]:pb-2.5 [&_th]:font-normal [&_th]:text-muted-foreground">
                        <thead className="text-right text-[0.9375rem] max-lg:sr-only">
                            <tr>
                                <th scope="col" className="text-left">
                                    Parfum
                                </th>
                                <th scope="col">Terjual</th>
                                <th scope="col">Penjualan</th>
                                <th scope="col">Modal</th>
                                <th scope="col">Biaya bayar</th>
                                <th scope="col">Untung</th>
                            </tr>
                        </thead>
                        <tbody className="max-lg:block">
                            {rows.map((row) => (
                                <tr
                                    key={row.name}
                                    className="border-t max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4 max-lg:py-4 lg:text-right"
                                >
                                    <td className="text-left font-medium">
                                        {row.name}
                                    </td>
                                    <Cell label="Terjual">{row.sold}</Cell>
                                    <Cell label="Penjualan">
                                        {formatRupiah(row.sales)}
                                    </Cell>
                                    <Cell label="Modal">
                                        {formatRupiah(row.cost)}
                                    </Cell>
                                    <Cell label="Biaya bayar">
                                        {formatRupiah(row.fee)}
                                    </Cell>
                                    <td
                                        className={cn(
                                            'font-medium max-lg:order-first max-lg:col-start-2 max-lg:row-start-1 max-lg:text-right',
                                            row.profit < 0 &&
                                                'text-destructive',
                                        )}
                                    >
                                        {money(row.profit)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            )}
        </>
    );
}

function Cell({
    label,
    children,
}: {
    label: string;
    children: string | number;
}) {
    return (
        <td className="max-lg:text-muted-foreground">
            <span className="lg:hidden" aria-hidden="true">
                {label}{' '}
            </span>
            {children}
        </td>
    );
}

Report.layout = { breadcrumbs: [{ title: 'Laporan', href: index() }] };
