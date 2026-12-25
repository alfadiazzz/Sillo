import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { adminHeading, AdminTitle, digits, Unit } from '@/components/admin/ui';
import Field from '@/components/field';
import { button, textLink } from '@/components/shop/ui';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { formatRupiah } from '@/lib/format';
import { index, store, update } from '@/routes/admin/vouchers';

type Voucher = {
    id: number;
    code: string;
    percent: boolean;
    value: number;
    label: string;
    max_discount: number | null;
    min_purchase: number;
    quota: number | null;
    is_active: boolean;
    uses_count: number;
    starts_on: string | null;
    ends_on: string | null;
    ended: boolean;
};

const day = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeZone: 'UTC',
});

function state(voucher: Voucher): string {
    if (!voucher.is_active) {
        return 'Dimatikan';
    }

    if (voucher.quota !== null && voucher.uses_count >= voucher.quota) {
        return 'Kuota habis';
    }

    if (voucher.ended) {
        return 'Sudah berakhir';
    }

    return voucher.ends_on
        ? `Sampai ${day.format(new Date(voucher.ends_on))}`
        : 'Tanpa batas waktu';
}

export default function Vouchers({ vouchers }: { vouchers: Voucher[] }) {
    const [editing, setEditing] = useState<Voucher | null>(null);
    const [saved, setSaved] = useState(0);

    return (
        <>
            <Head title="Voucher" />
            <AdminTitle title="Voucher" />
            {vouchers.length === 0 ? (
                <p className="mb-8">Belum ada voucher.</p>
            ) : (
                <ul className="mb-8">
                    {vouchers.map((voucher) => (
                        <li
                            key={voucher.id}
                            className="grid grid-cols-[1fr_auto] gap-x-6 border-t py-4 lg:grid-cols-[9.5rem_1fr_8rem_11rem_4rem] lg:items-center"
                        >
                            <p className="font-medium">{voucher.code}</p>
                            <p className="max-lg:order-3 max-lg:col-span-2">
                                {voucher.label}
                                {voucher.max_discount &&
                                    `, paling banyak ${formatRupiah(voucher.max_discount)}`}
                                {voucher.min_purchase > 0 &&
                                    `, belanja minimal ${formatRupiah(voucher.min_purchase)}`}
                            </p>
                            <p className="max-lg:order-4">
                                {voucher.uses_count}
                                {voucher.quota === null
                                    ? ' terpakai'
                                    : ` dari ${voucher.quota}`}
                            </p>
                            <p className="max-lg:order-5">{state(voucher)}</p>
                            <button
                                type="button"
                                aria-label={`Ubah voucher ${voucher.code}`}
                                onClick={() => setEditing(voucher)}
                                className={`${textLink} max-lg:order-2`}
                            >
                                Ubah
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <VoucherForm
                key={editing ? `ubah-${editing.id}` : `baru-${saved}`}
                voucher={editing}
                onDone={() => {
                    setEditing(null);
                    setSaved((count) => count + 1);
                }}
            />
        </>
    );
}

function VoucherForm({
    voucher,
    onDone,
}: {
    voucher: Voucher | null;
    onDone: () => void;
}) {
    const form = useForm({
        code: voucher?.code ?? '',
        percent: voucher?.percent ?? true,
        value: String(voucher?.value ?? ''),
        max_discount: String(voucher?.max_discount ?? ''),
        min_purchase: String(voucher?.min_purchase || ''),
        quota: String(voucher?.quota ?? ''),
        starts_on: voucher?.starts_on ?? '',
        ends_on: voucher?.ends_on ?? '',
        is_active: voucher?.is_active ?? true,
    });
    const { data } = form;

    const number = (
        key: 'value' | 'max_discount' | 'min_purchase' | 'quota',
        label: string,
        hint?: string,
        unit?: string,
    ) => (
        <Field id={key} label={label} hint={hint} error={form.errors[key]}>
            {(props) => {
                const control = (
                    <Input
                        {...props}
                        inputMode="numeric"
                        required={key === 'value'}
                        className="h-12"
                        value={data[key]}
                        onChange={(event) =>
                            form.setData(key, digits(event.target.value))
                        }
                    />
                );

                return unit ? <Unit unit={unit}>{control}</Unit> : control;
            }}
        </Field>
    );
    const date = (key: 'starts_on' | 'ends_on', label: string) => (
        <Field
            id={key}
            label={label}
            hint="Boleh kosong"
            error={form.errors[key]}
        >
            {(props) => (
                <Input
                    {...props}
                    type="date"
                    className="h-12"
                    value={data[key]}
                    onChange={(event) => form.setData(key, event.target.value)}
                />
            )}
        </Field>
    );

    return (
        <section
            ref={(element) => {
                if (element && voucher) {
                    element.querySelector('input')?.focus();
                }
            }}
            className="max-w-170 border-t pt-8"
        >
            <h2 className={adminHeading}>
                {voucher ? `Ubah ${voucher.code}` : 'Voucher baru'}
            </h2>
            <form
                className="mt-4.5 space-y-4.5"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(voucher ? update(voucher.id) : store(), {
                        preserveScroll: true,
                        onSuccess: onDone,
                    });
                }}
            >
                <Field
                    id="code"
                    label="Kode"
                    hint="Huruf dan angka tanpa spasi"
                    error={form.errors.code}
                >
                    {(props) => (
                        <Input
                            {...props}
                            required
                            autoComplete="off"
                            className="h-12 uppercase"
                            value={data.code}
                            onChange={(event) =>
                                form.setData('code', event.target.value)
                            }
                        />
                    )}
                </Field>
                <fieldset>
                    <legend className="font-medium">Jenis potongan</legend>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                        {([true, false] as const).map((percent) => (
                            <button
                                key={String(percent)}
                                type="button"
                                aria-pressed={data.percent === percent}
                                onClick={() => form.setData('percent', percent)}
                                className={button(
                                    data.percent === percent ? 'dark' : 'line',
                                )}
                            >
                                {percent ? 'Persen' : 'Rupiah'}
                            </button>
                        ))}
                    </div>
                </fieldset>
                <div className="grid gap-4.5 sm:grid-cols-2">
                    {number(
                        'value',
                        data.percent
                            ? 'Besar potongan'
                            : 'Besar potongan (rupiah)',
                        undefined,
                        data.percent ? '%' : undefined,
                    )}
                    {data.percent &&
                        number(
                            'max_discount',
                            'Potongan paling banyak (rupiah)',
                            'Kosongkan kalau tidak dibatasi',
                        )}
                    {number(
                        'min_purchase',
                        'Belanja minimal (rupiah)',
                        'Boleh kosong',
                    )}
                    {number(
                        'quota',
                        'Jumlah pemakaian',
                        'Kosongkan kalau tidak dibatasi',
                    )}
                    {date('starts_on', 'Mulai')}
                    {date('ends_on', 'Sampai')}
                </div>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <Checkbox
                        className="size-5"
                        checked={data.is_active}
                        onCheckedChange={(on) =>
                            form.setData('is_active', on === true)
                        }
                    />
                    Voucher bisa dipakai
                </label>
                <p className="text-muted-foreground">
                    Voucher memotong harga barang, tidak memotong ongkir. Satu
                    pesanan hanya bisa memakai satu.
                </p>
                <div className="flex gap-6">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={button()}
                    >
                        Simpan voucher
                    </button>
                    {voucher && (
                        <button
                            type="button"
                            onClick={onDone}
                            className={textLink}
                        >
                            Batal
                        </button>
                    )}
                </div>
            </form>
        </section>
    );
}

Vouchers.layout = { breadcrumbs: [{ title: 'Voucher', href: index() }] };
