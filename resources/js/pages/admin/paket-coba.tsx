import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import {
    adminHeading,
    AdminTitle,
    digits,
    Select,
    Unit,
} from '@/components/admin/ui';
import Field from '@/components/field';
import InputError from '@/components/input-error';
import { button, textLink } from '@/components/shop/ui';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
    destroy,
    discount as discountRoute,
    index,
    store,
    update,
} from '@/routes/admin/bundles';

type Bundle = {
    id: number;
    name: string;
    is_visible: boolean;
    perfumes: { id: number; name: string; buyable: boolean }[];
};
type Option = { id: number; name: string };

const SLOTS = [0, 1, 2, 3, 4];

export default function Bundles({
    bundles,
    perfumes,
    discount,
}: {
    bundles: Bundle[];
    perfumes: Option[];
    discount: number;
}) {
    const [editing, setEditing] = useState<Bundle | null>(null);
    const [saved, setSaved] = useState(0);
    const rate = useForm({ discount: String(discount) });

    return (
        <>
            <Head title="Paket coba" />
            <AdminTitle title="Paket coba" />
            <div className="grid items-start gap-x-18 gap-y-9 lg:grid-cols-[1fr_25rem]">
                <div>
                    {bundles.length === 0 && (
                        <p className="mb-6">
                            Belum ada paket susunanmu. Pembeli tetap bisa
                            menyusun paketnya sendiri.
                        </p>
                    )}
                    <ul>
                        {bundles.map((bundle) => {
                            const missing = bundle.perfumes
                                .filter((perfume) => !perfume.buyable)
                                .map((perfume) => perfume.name);

                            return (
                                <li
                                    key={bundle.id}
                                    className="flex flex-col gap-x-6 border-t py-4 md:flex-row md:items-center md:justify-between"
                                >
                                    <div>
                                        <h2 className="text-[1.625rem]">
                                            {bundle.name}
                                        </h2>
                                        <p>
                                            {bundle.perfumes
                                                .map((perfume) => perfume.name)
                                                .join(', ')}
                                        </p>
                                        <p
                                            className={
                                                missing.length
                                                    ? 'mt-1 text-destructive'
                                                    : 'mt-1'
                                            }
                                        >
                                            {!bundle.is_visible
                                                ? 'Disembunyikan'
                                                : missing.length
                                                  ? `Tidak bisa dibeli, ${missing.join(', ')} habis atau disembunyikan`
                                                  : 'Tampil'}
                                        </p>
                                    </div>
                                    <div className="flex gap-5">
                                        <button
                                            type="button"
                                            aria-label={`Ubah ${bundle.name}`}
                                            onClick={() => setEditing(bundle)}
                                            className={textLink}
                                        >
                                            Ubah
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={`Hapus ${bundle.name}`}
                                            onClick={() => {
                                                if (
                                                    confirm(
                                                        `Hapus paket ${bundle.name}? Pesanan lama tidak berubah.`,
                                                    )
                                                ) {
                                                    router.delete(
                                                        destroy(bundle.id),
                                                        {
                                                            preserveScroll: true,
                                                            onSuccess: () =>
                                                                setEditing(
                                                                    null,
                                                                ),
                                                        },
                                                    );
                                                }
                                            }}
                                            className={textLink}
                                        >
                                            Hapus
                                        </button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                    <section className="mt-2 border-t pt-6">
                        <h2 className={adminHeading}>
                            Diskon untuk semua paket
                        </h2>
                        <p className="mt-1.5 mb-3.5">
                            Berlaku juga untuk paket yang disusun pembeli.
                        </p>
                        <form
                            className="flex items-end gap-2.5"
                            onSubmit={(event) => {
                                event.preventDefault();
                                rate.submit(discountRoute(), {
                                    preserveScroll: true,
                                });
                            }}
                        >
                            <Field
                                id="discount"
                                label="Diskon"
                                error={rate.errors.discount}
                                className="w-35"
                            >
                                {(props) => (
                                    <Unit unit="%">
                                        <Input
                                            {...props}
                                            required
                                            inputMode="numeric"
                                            className="h-12"
                                            value={rate.data.discount}
                                            onChange={(event) =>
                                                rate.setData(
                                                    'discount',
                                                    digits(event.target.value),
                                                )
                                            }
                                        />
                                    </Unit>
                                )}
                            </Field>
                            <button
                                type="submit"
                                disabled={rate.processing}
                                className={button('line')}
                            >
                                Simpan
                            </button>
                        </form>
                    </section>
                </div>
                <BundleForm
                    key={editing ? `ubah-${editing.id}` : `baru-${saved}`}
                    bundle={editing}
                    perfumes={perfumes}
                    onDone={() => {
                        setEditing(null);
                        setSaved((count) => count + 1);
                    }}
                />
            </div>
        </>
    );
}

function BundleForm({
    bundle,
    perfumes,
    onDone,
}: {
    bundle: Bundle | null;
    perfumes: Option[];
    onDone: () => void;
}) {
    const form = useForm({
        name: bundle?.name ?? '',
        perfumes: SLOTS.map((slot) => String(bundle?.perfumes[slot]?.id ?? '')),
        is_visible: bundle?.is_visible ?? true,
    });
    const problem = Object.entries(form.errors).find(([key]) =>
        key.startsWith('perfumes'),
    )?.[1];

    return (
        <section className="rounded-md bg-muted px-5 py-6">
            <h2 className={adminHeading}>
                {bundle ? 'Ubah paket' : 'Paket baru'}
            </h2>
            <form
                className="mt-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(bundle ? update(bundle.id) : store(), {
                        preserveScroll: true,
                        onSuccess: onDone,
                    });
                }}
            >
                <Field id="name" label="Nama paket" error={form.errors.name}>
                    {(props) => (
                        <Input
                            {...props}
                            required
                            maxLength={60}
                            className="h-12"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                        />
                    )}
                </Field>
                <fieldset className="mt-4.5 space-y-2">
                    <legend className="font-medium">
                        Lima parfum, masing-masing 2 ml
                    </legend>
                    {SLOTS.map((slot) => (
                        <Select
                            key={slot}
                            required
                            aria-label={`Parfum ${slot + 1}`}
                            aria-invalid={problem ? true : undefined}
                            className="bg-muted"
                            value={form.data.perfumes[slot]}
                            onChange={(event) =>
                                form.setData(
                                    'perfumes',
                                    form.data.perfumes.map((id, i) =>
                                        i === slot ? event.target.value : id,
                                    ),
                                )
                            }
                        >
                            <option value="">Pilih parfum {slot + 1}</option>
                            {perfumes.map(({ id, name }) => (
                                <option
                                    key={id}
                                    value={id}
                                    disabled={
                                        form.data.perfumes.includes(
                                            String(id),
                                        ) &&
                                        form.data.perfumes[slot] !== String(id)
                                    }
                                >
                                    {name}
                                </option>
                            ))}
                        </Select>
                    ))}
                    <InputError message={problem} />
                </fieldset>
                <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3">
                    <Checkbox
                        className="size-5"
                        checked={form.data.is_visible}
                        onCheckedChange={(on) =>
                            form.setData('is_visible', on === true)
                        }
                    />
                    Tampilkan di toko
                </label>
                <div className="mt-4 flex gap-6">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={button()}
                    >
                        Simpan paket
                    </button>
                    {bundle && (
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

Bundles.layout = { breadcrumbs: [{ title: 'Paket coba', href: index() }] };
