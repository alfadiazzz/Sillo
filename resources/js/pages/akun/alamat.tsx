import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Field, { controlClass } from '@/components/field';
import DestinationPicker from '@/components/shop/destination-picker';
import {
    button,
    pageTitle,
    sectionTitle,
    textLink,
} from '@/components/shop/ui';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import type { Address } from '@/lib/shop';
import { destroy, store, update } from '@/routes/addresses';

function AddressForm({
    address,
    onDone,
}: {
    address?: Address;
    onDone?: () => void;
}) {
    const [place, setPlace] = useState(address?.place ?? null);
    const form = useForm({
        label: address?.label ?? '',
        name: address?.name ?? '',
        phone: address?.phone ?? '',
        address: address?.address ?? '',
        destination: address?.place.token ?? '',
        is_main: address?.is_main ?? false,
    });
    const { errors } = form;
    const id = address ? `alamat-${address.id}` : 'alamat-baru';
    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(address ? update(address.id) : store(), {
            preserveScroll: true,
            onSuccess: onDone,
        });
    };
    const input = (
        name: 'label' | 'name' | 'phone',
        label: string,
        props: React.ComponentProps<typeof Input>,
    ) => (
        <Field id={`${id}-${name}`} label={label} error={errors[name]}>
            {(control) => (
                <Input
                    {...control}
                    value={form.data[name]}
                    onChange={({ target }) => form.setData(name, target.value)}
                    required
                    className="h-12"
                    {...props}
                />
            )}
        </Field>
    );

    return (
        <form onSubmit={submit} className="mt-4.5 max-w-160 space-y-4.5">
            <div className="grid gap-4.5 md:grid-cols-2 md:gap-5">
                {input('label', 'Nama alamat', {
                    maxLength: 40,
                    placeholder: 'Rumah, kantor, atau lainnya',
                })}
                {input('name', 'Nama penerima', {
                    maxLength: 100,
                    autoComplete: 'name',
                })}
                {input('phone', 'Nomor HP', {
                    type: 'tel',
                    autoComplete: 'tel',
                    placeholder: '08',
                })}
                <DestinationPicker
                    value={place}
                    error={errors.destination}
                    onChange={(destination) => {
                        setPlace(destination);
                        form.setData('destination', destination?.token ?? '');
                    }}
                />
            </div>
            <Field
                id={`${id}-address`}
                label="Alamat lengkap"
                error={errors.address}
            >
                {(control) => (
                    <textarea
                        {...control}
                        required
                        rows={3}
                        maxLength={500}
                        autoComplete="street-address"
                        placeholder="Jalan, nomor rumah, RT dan RW"
                        value={form.data.address}
                        onChange={({ target }) =>
                            form.setData('address', target.value)
                        }
                        className={controlClass}
                    />
                )}
            </Field>
            {!address?.is_main && (
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <Checkbox
                        checked={form.data.is_main}
                        onCheckedChange={(checked) =>
                            form.setData('is_main', checked === true)
                        }
                    />
                    Jadikan alamat utama
                </label>
            )}
            <div className="flex items-center gap-6">
                <button
                    type="submit"
                    disabled={form.processing}
                    className={button()}
                >
                    Simpan alamat
                </button>
                {address && (
                    <button type="button" onClick={onDone} className={textLink}>
                        Batal
                    </button>
                )}
            </div>
        </form>
    );
}

export default function Addresses({ addresses }: { addresses: Address[] }) {
    const [editing, setEditing] = useState<number | null>(null);

    return (
        <>
            <Head title="Alamat" />
            <h1 className={pageTitle}>Alamat</h1>
            {addresses.length === 0 && (
                <p className="mt-3.5 max-w-120">
                    Belum ada alamat. Alamat yang disimpan langsung terisi saat
                    kamu checkout.
                </p>
            )}
            <ul className="mt-5 md:mt-9">
                {addresses.map((address) => (
                    <li key={address.id} className="border-t py-5">
                        {editing === address.id ? (
                            <>
                                <h2 className={sectionTitle}>
                                    Ubah {address.label}
                                </h2>
                                <AddressForm
                                    address={address}
                                    onDone={() => setEditing(null)}
                                />
                            </>
                        ) : (
                            <div className="md:grid md:grid-cols-[10rem_minmax(0,1fr)_auto] md:gap-6">
                                <div>
                                    <h2 className="font-sans text-base font-medium">
                                        {address.label}
                                    </h2>
                                    {address.is_main && (
                                        <p className="text-muted-foreground">
                                            Alamat utama
                                        </p>
                                    )}
                                </div>
                                <div className="mt-1.5 md:mt-0">
                                    <p>
                                        {address.name}, {address.phone}
                                    </p>
                                    <p>
                                        {address.address}, {address.place.label}
                                    </p>
                                    {!address.place.served && (
                                        <p className="text-destructive">
                                            Belum bisa kami kirimi.
                                        </p>
                                    )}
                                </div>
                                <div className="flex gap-4.5 md:-mt-2.5">
                                    <button
                                        type="button"
                                        aria-label={`Ubah alamat ${address.label}`}
                                        onClick={() => setEditing(address.id)}
                                        className={textLink}
                                    >
                                        Ubah
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Hapus alamat ${address.label}`}
                                        onClick={() =>
                                            router.delete(destroy(address.id), {
                                                preserveScroll: true,
                                            })
                                        }
                                        className={textLink}
                                    >
                                        Hapus
                                    </button>
                                </div>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
            <section className="border-t pt-7">
                <h2 className={sectionTitle}>Tambah alamat</h2>
                {/* Kuncinya berubah setelah tersimpan, jadi isiannya kosong lagi. */}
                <AddressForm key={addresses.map(({ id }) => id).join()} />
            </section>
        </>
    );
}
