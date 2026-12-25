import { Head, useForm } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { AdminTitle, digits, Switch, Unit } from '@/components/admin/ui';
import Field from '@/components/field';
import InputError from '@/components/input-error';
import DestinationPicker from '@/components/shop/destination-picker';
import { button, Notice } from '@/components/shop/ui';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { formatMl, SIZES } from '@/lib/format';
import { edit, update } from '@/routes/admin/settings';

type Settings = {
    sales_closed: boolean;
    shrinkage: number;
    packaging_cost: number;
    weights: Record<string, number | null>;
    origin: string | null;
    couriers: string[];
    blocked_provinces: string[];
    payment_fees: { qris: number; gopay: number; transfer: number };
    contact: { email: string | null; whatsapp: string | null };
    shipping_time: string;
    usage_estimates: Record<string, string>;
    has_example_values: boolean;
};

const comma = (value: number) => String(value).replace('.', ',');

export default function SettingsPage({
    settings,
    couriers,
    provinces,
}: {
    settings: Settings;
    couriers: Record<string, string>;
    provinces: string[];
}) {
    const form = useForm({
        sales_closed: settings.sales_closed,
        shrinkage: comma(settings.shrinkage / 10),
        packaging_cost: String(settings.packaging_cost),
        weights: Object.fromEntries(
            [...SIZES, 'box'].map((key) => [
                key,
                String(settings.weights[key] ?? ''),
            ]),
        ),
        origin: null as string | null,
        couriers: settings.couriers,
        blocked_provinces: settings.blocked_provinces,
        payment_fees: {
            qris: comma(settings.payment_fees.qris / 100),
            gopay: comma(settings.payment_fees.gopay / 100),
            transfer: String(settings.payment_fees.transfer),
        },
        contact: {
            email: settings.contact.email ?? '',
            whatsapp: settings.contact.whatsapp ?? '',
        },
        shipping_time: settings.shipping_time,
        usage_estimates: Object.fromEntries(
            SIZES.map((size) => [size, settings.usage_estimates[size] ?? '']),
        ),
    });
    const { data } = form;
    const errors = form.errors as Record<string, string | undefined>;
    const toggle = (list: string[], key: string, on: boolean) =>
        on ? [...list, key] : list.filter((item) => item !== key);

    const input = (
        id: string,
        label: string,
        value: string,
        change: (value: string) => void,
        props: React.ComponentProps<typeof Input> & {
            unit?: string;
            hint?: string;
        } = {},
    ) => {
        const { unit, hint, ...rest } = props;

        return (
            <Field id={id} label={label} hint={hint} error={errors[id]}>
                {(field) => {
                    const control = (
                        <Input
                            {...field}
                            {...rest}
                            className="h-12"
                            value={value}
                            onChange={(event) => change(event.target.value)}
                        />
                    );

                    return unit ? <Unit unit={unit}>{control}</Unit> : control;
                }}
            </Field>
        );
    };

    return (
        <>
            <Head title="Pengaturan" />
            <AdminTitle title="Pengaturan" />
            {settings.has_example_values && (
                <Notice title="Sebagian isian masih contoh" className="mb-8">
                    Periksa berat paket, kota asal, dan kurir. Tanda ini hilang
                    setelah kamu menyimpan.
                </Notice>
            )}
            <form
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(update(), { preserveScroll: true });
                }}
            >
                <Block
                    title="Tutup penjualan"
                    text="Checkout baru ditolak dan toko menampilkan pemberitahuan. Pesanan yang sudah dibayar tetap berjalan."
                >
                    <Switch
                        label="Penjualan ditutup"
                        hint={
                            data.sales_closed
                                ? 'Toko tidak menerima pesanan baru.'
                                : 'Toko menerima pesanan.'
                        }
                        checked={data.sales_closed}
                        onChange={(on) => form.setData('sales_closed', on)}
                    />
                </Block>
                <Block
                    title="Penuangan"
                    text="Dipakai untuk menghitung stok dan modal."
                >
                    <Two>
                        {input(
                            'shrinkage',
                            'Susut per decant',
                            data.shrinkage,
                            (value) => form.setData('shrinkage', value),
                            { unit: 'ml', inputMode: 'decimal' },
                        )}
                        {input(
                            'packaging_cost',
                            'Biaya kemasan per decant (rupiah)',
                            data.packaging_cost,
                            (value) =>
                                form.setData('packaging_cost', digits(value)),
                            { inputMode: 'numeric' },
                        )}
                    </Two>
                </Block>
                <Block
                    title="Berat paket"
                    text="Dipakai untuk menghitung ongkir. Selama belum lengkap, pembeli belum bisa checkout."
                >
                    <Two>
                        {Object.keys(data.weights)
                            .sort(
                                (a, b) =>
                                    (Number(a) || 999) - (Number(b) || 999),
                            )
                            .map((key) => (
                                <div key={key}>
                                    {input(
                                        `weights.${key}`,
                                        key === 'box'
                                            ? 'Kardus dan pelindung'
                                            : `Decant ${formatMl(Number(key))}`,
                                        data.weights[key],
                                        (value) =>
                                            form.setData('weights', {
                                                ...data.weights,
                                                [key]: digits(value),
                                            }),
                                        {
                                            unit: 'gram',
                                            inputMode: 'numeric',
                                            placeholder: 'Belum diisi',
                                        },
                                    )}
                                </div>
                            ))}
                    </Two>
                </Block>
                <Block
                    title="Pengiriman"
                    text="Nyalakan kurir hanya setelah mereka memastikan mau membawa parfum."
                >
                    <p>
                        Kota asal sekarang:{' '}
                        <span className="font-medium">
                            {settings.origin ?? 'belum diisi'}
                        </span>
                    </p>
                    <div className="mt-3">
                        <DestinationPicker
                            allowUnserved
                            value={null}
                            error={errors.origin}
                            onChange={(destination) =>
                                form.setData(
                                    'origin',
                                    destination?.token ?? null,
                                )
                            }
                        />
                    </div>
                    <div className="mt-4 divide-y border-y">
                        {Object.entries(couriers).map(([key, name]) => (
                            <Switch
                                key={key}
                                label={name}
                                checked={data.couriers.includes(key)}
                                onChange={(on) =>
                                    form.setData(
                                        'couriers',
                                        toggle(data.couriers, key, on),
                                    )
                                }
                            />
                        ))}
                    </div>
                    <details className="mt-3">
                        <summary className="flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">
                            Provinsi yang tidak dilayani:{' '}
                            {data.blocked_provinces.length || 'tidak ada'}
                        </summary>
                        <fieldset className="mt-2 grid sm:grid-cols-2">
                            <legend className="sr-only">
                                Provinsi yang tidak dilayani
                            </legend>
                            {provinces.map((province) => (
                                <label
                                    key={province}
                                    className="flex min-h-11 cursor-pointer items-center gap-3"
                                >
                                    <Checkbox
                                        className="size-5"
                                        checked={data.blocked_provinces.includes(
                                            province,
                                        )}
                                        onCheckedChange={(on) =>
                                            form.setData(
                                                'blocked_provinces',
                                                toggle(
                                                    data.blocked_provinces,
                                                    province,
                                                    on === true,
                                                ),
                                            )
                                        }
                                    />
                                    {province}
                                </label>
                            ))}
                        </fieldset>
                    </details>
                </Block>
                <Block
                    title="Biaya pembayaran"
                    text="Dipotong dari untung di laporan. Cek tarif terbaru di Midtrans."
                >
                    <div className="max-w-60 space-y-3.5">
                        {(
                            [
                                ['qris', 'QRIS', '%'],
                                ['gopay', 'GoPay', '%'],
                                ['transfer', 'Transfer bank (rupiah)', ''],
                            ] as const
                        ).map(([key, label, unit]) => (
                            <div key={key}>
                                {input(
                                    `payment_fees.${key}`,
                                    label,
                                    data.payment_fees[key],
                                    (value) =>
                                        form.setData('payment_fees', {
                                            ...data.payment_fees,
                                            [key]:
                                                key === 'transfer'
                                                    ? digits(value)
                                                    : value,
                                        }),
                                    { unit, inputMode: 'decimal' },
                                )}
                            </div>
                        ))}
                    </div>
                </Block>
                <Block
                    title="Kontak toko"
                    text="Tampil di email dan halaman bantuan."
                >
                    <Two>
                        {input(
                            'contact.email',
                            'Email toko',
                            data.contact.email,
                            (email) =>
                                form.setData('contact', {
                                    ...data.contact,
                                    email,
                                }),
                            { type: 'email', placeholder: 'Belum diisi' },
                        )}
                        {input(
                            'contact.whatsapp',
                            'Nomor WhatsApp',
                            data.contact.whatsapp,
                            (whatsapp) =>
                                form.setData('contact', {
                                    ...data.contact,
                                    whatsapp,
                                }),
                            { type: 'tel', placeholder: 'Belum diisi' },
                        )}
                    </Two>
                </Block>
                <Block
                    title="Waktu pengiriman"
                    text="Tampil di halaman Pengiriman. Kalau kosong, bagiannya tidak ditampilkan."
                >
                    {input(
                        'shipping_time',
                        'Kapan paket diserahkan ke kurir',
                        data.shipping_time,
                        (value) => form.setData('shipping_time', value),
                        {
                            maxLength: 300,
                            placeholder: 'Berapa hari sejak pembayaran masuk',
                        },
                    )}
                </Block>
                <Block
                    title="Perkiraan pemakaian"
                    text="Tampil di toko, supaya pembeli tahu satu ukuran cukup untuk berapa lama."
                >
                    <Two>
                        {SIZES.map((size) => (
                            <div key={size}>
                                {input(
                                    `usage_estimates.${size}`,
                                    formatMl(size),
                                    data.usage_estimates[size],
                                    (value) =>
                                        form.setData('usage_estimates', {
                                            ...data.usage_estimates,
                                            [size]: value,
                                        }),
                                    { placeholder: 'Belum diisi' },
                                )}
                            </div>
                        ))}
                    </Two>
                </Block>
                <div className="border-t pt-6">
                    {form.hasErrors && (
                        <InputError
                            className="mb-3"
                            message="Ada isian yang perlu diperbaiki. Belum ada yang tersimpan."
                        />
                    )}
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={button()}
                    >
                        Simpan pengaturan
                    </button>
                </div>
            </form>
        </>
    );
}

function Block({
    title,
    text,
    children,
}: {
    title: string;
    text: string;
    children: ReactNode;
}) {
    return (
        <section className="grid gap-x-16 gap-y-4.5 border-t py-7 md:py-9 lg:grid-cols-[20rem_1fr]">
            <div>
                <h2 className="text-[1.625rem] leading-tight">{title}</h2>
                <p className="mt-1.5 text-muted-foreground">{text}</p>
            </div>
            <div className="min-w-0">{children}</div>
        </section>
    );
}

function Two({ children }: { children: ReactNode }) {
    return <div className="grid gap-4.5 sm:grid-cols-2">{children}</div>;
}

SettingsPage.layout = { breadcrumbs: [{ title: 'Pengaturan', href: edit() }] };
