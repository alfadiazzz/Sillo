import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Select } from '@/components/admin/ui';
import Field, { controlClass } from '@/components/field';
import DecantRow from '@/components/shop/decant-row';
import DestinationPicker from '@/components/shop/destination-picker';
import type { Destination } from '@/components/shop/destination-picker';
import {
    button,
    Columns,
    inlineLink,
    MoneySummary,
    Notice,
    pageTitle,
    sectionTitle,
    textLink,
} from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatRupiah } from '@/lib/format';
import { postJson, RequestFailed } from '@/lib/http';
import { cartMoney } from '@/lib/shop';
import type { Address, CartData } from '@/lib/shop';
import { login } from '@/routes';
import { show as showCart } from '@/routes/cart';
import { rates as ratesRoute, store } from '@/routes/checkout';

type Rate = { key: string; name: string; cost: number; etd: string };

type Shipping =
    | { state: 'idle' }
    | { state: 'loading' }
    | { state: 'failed'; message: string }
    | { state: 'ready'; rates: Rate[] };

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="mt-10 nth-2:mt-0 md:mt-14 md:nth-2:mt-0">
            <h2 className={sectionTitle}>{title}</h2>
            <div className="mt-4 space-y-4.5 md:mt-5">{children}</div>
        </section>
    );
}

function CourierList({
    shipping,
    chosen,
    onChoose,
    onRetry,
}: {
    shipping: Shipping;
    chosen: string;
    onChoose: (key: string) => void;
    onRetry: () => void;
}) {
    if (shipping.state === 'idle') {
        return (
            <p className="text-muted-foreground">
                Pilihan kurir muncul setelah kamu memilih kecamatan atau kota.
            </p>
        );
    }

    if (shipping.state === 'loading') {
        return <p role="status">Menghitung ongkir…</p>;
    }

    if (shipping.state === 'failed') {
        return (
            <>
                <Notice error role="alert" title="Ongkir belum bisa dihitung">
                    <p>{shipping.message} Isian dan keranjangmu tetap aman.</p>
                </Notice>
                <button
                    type="button"
                    onClick={onRetry}
                    className={button('line')}
                >
                    Coba lagi
                </button>
            </>
        );
    }

    return (
        <fieldset className="border-b border-border">
            <legend className="sr-only">Kurir</legend>
            {shipping.rates.map((rate) => (
                <label
                    key={rate.key}
                    className="flex cursor-pointer items-center gap-3.5 border-t border-border py-4"
                >
                    <input
                        type="radio"
                        name="courier"
                        value={rate.key}
                        checked={rate.key === chosen}
                        onChange={() => onChoose(rate.key)}
                        className="size-5 accent-foreground"
                    />
                    <span className="flex-1">
                        <span className="block font-medium">{rate.name}</span>
                        {rate.etd && (
                            <span className="text-muted-foreground">
                                Perkiraan {rate.etd}
                            </span>
                        )}
                    </span>
                    <span>{formatRupiah(rate.cost)}</span>
                </label>
            ))}
        </fieldset>
    );
}

export default function CheckoutPage({
    cart,
    checkoutKey,
    contact,
    addresses,
}: {
    cart: CartData;
    checkoutKey: string;
    contact: { name: string; email: string } | null;
    addresses: Address[];
}) {
    const { auth } = usePage().props;
    const usable = addresses.filter(({ place }) => place.served);
    const [saved, setSaved] = useState<Address | null>(usable[0] ?? null);
    const [place, setPlace] = useState<Destination | null>(
        saved?.place ?? null,
    );
    const [shipping, setShipping] = useState<Shipping>({ state: 'idle' });
    const latest = useRef(0);
    const top = useRef<HTMLDivElement>(null);
    const form = useForm({
        checkout_key: checkoutKey,
        name: saved?.name ?? contact?.name ?? '',
        email: contact?.email ?? '',
        phone: saved?.phone ?? '',
        address: saved?.address ?? '',
        address_note: '',
        destination: '',
        courier: '',
        total: 0,
    });
    // `cart` datang untuk masalah yang tidak terikat ke satu isian.
    const errors = form.errors as typeof form.errors & { cart?: string };
    const rate =
        shipping.state === 'ready'
            ? shipping.rates.find(({ key }) => key === form.data.courier)
            : undefined;
    const money = cartMoney(cart, rate?.cost ?? null);

    const loadRates = async (destination: Destination | null) => {
        const request = ++latest.current;
        form.setData((data) => ({
            ...data,
            destination: destination?.token ?? '',
            courier: '',
        }));

        if (!destination) {
            setShipping({ state: 'idle' });

            return;
        }

        setShipping({ state: 'loading' });

        try {
            const { rates } = await postJson<{ rates: Rate[] }>(
                ratesRoute.url(),
                { destination: destination.token },
            );

            if (request === latest.current) {
                setShipping({ state: 'ready', rates });
                form.setData('courier', rates[0].key);
            }
        } catch (error) {
            if (request === latest.current) {
                setShipping({
                    state: 'failed',
                    message:
                        error instanceof RequestFailed
                            ? error.message
                            : 'Layanan pengecek ongkir sedang tidak menjawab.',
                });
            }
        }
    };

    // Ongkir untuk alamat utama langsung dihitung saat halaman dibuka.
    useEffect(() => {
        if (place) {
            void loadRates(place);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const chooseSaved = (address: Address | null) => {
        setSaved(address);
        setPlace(address?.place ?? null);
        form.setData((data) => ({
            ...data,
            name: address?.name ?? contact?.name ?? '',
            phone: address?.phone ?? '',
            address: address?.address ?? '',
        }));
        void loadRates(address?.place ?? null);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({ ...data, total: money.total }));
        form.post(store.url(), {
            preserveScroll: 'errors',
            onError: () =>
                top.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                }),
        });
    };

    const input = (
        name: 'name' | 'email' | 'phone' | 'address_note',
        label: string,
        props: React.ComponentProps<typeof Input> = {},
    ) => (
        <Field id={name} label={label} error={errors[name]}>
            {(control) => (
                <Input
                    {...control}
                    name={name}
                    value={form.data[name]}
                    onChange={({ target }) => form.setData(name, target.value)}
                    className="h-12"
                    {...props}
                />
            )}
        </Field>
    );

    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-16 md:pt-10 md:pb-28`}>
            <Head title="Checkout" />
            <h1 className={pageTitle}>Checkout</h1>
            <form onSubmit={submit}>
                <Columns
                    className="mt-6 md:mt-12"
                    aside={
                        <>
                            <div className="flex items-baseline justify-between">
                                <h2 className="text-[1.625rem]">Pesananmu</h2>
                                <Link href={showCart()} className={textLink}>
                                    Ubah
                                </Link>
                            </div>
                            <ul className="mt-2 space-y-3.5">
                                {[
                                    ...cart.lines,
                                    ...cart.packs.flatMap(
                                        ({ perfumes }) => perfumes,
                                    ),
                                ].map((line) => (
                                    <DecantRow
                                        key={line.key}
                                        name={line.name}
                                        brand={line.brand}
                                        color={line.color}
                                        size={line.size}
                                        quantity={line.quantity}
                                        total={line.price * line.quantity}
                                    />
                                ))}
                            </ul>
                            <div className="my-5 border-t border-border" />
                            <MoneySummary
                                money={{ ...money, courier: rate?.name }}
                                shippingText="Belum terhitung"
                            />
                            <button
                                type="submit"
                                disabled={!rate || form.processing}
                                className={button('dark', 'mt-5 w-full')}
                            >
                                {form.processing
                                    ? 'Membuat pesanan…'
                                    : 'Buat pesanan dan bayar'}
                            </button>
                            <p className="mt-3.5 text-[0.9375rem] text-muted-foreground">
                                {rate
                                    ? 'Setelah pesanan dibuat, stoknya ditahan 60 menit untukmu.'
                                    : 'Tombol ini aktif setelah ongkirnya terhitung.'}
                            </p>
                            <p className="mt-2 text-[0.9375rem]">
                                Dengan memesan, kamu setuju dengan{' '}
                                <a
                                    href="/pengembalian"
                                    target="_blank"
                                    className="font-medium underline underline-offset-4"
                                >
                                    syarat pengembalian
                                </a>
                                .
                            </p>
                        </>
                    }
                >
                    <div ref={top} className="scroll-mt-4">
                        {form.hasErrors && (
                            <Notice
                                error
                                role="alert"
                                title={
                                    errors.cart
                                        ? 'Pesanan belum dibuat'
                                        : 'Ada isian yang perlu diperbaiki'
                                }
                                className="mb-7"
                            >
                                <p>
                                    {errors.cart ??
                                        'Periksa catatan merah di bawah isiannya.'}
                                </p>
                                {errors.cart && (
                                    <Link
                                        href={showCart()}
                                        className={textLink}
                                    >
                                        Periksa keranjang
                                    </Link>
                                )}
                            </Notice>
                        )}
                    </div>
                    <Section title="Penerima">
                        {!auth.user && (
                            <p className="text-muted-foreground">
                                Sudah punya akun?{' '}
                                <Link href={login()} className={inlineLink}>
                                    Masuk
                                </Link>{' '}
                                untuk memakai alamat tersimpan.
                            </p>
                        )}
                        {usable.length > 0 && (
                            <Field
                                id="alamat-tersimpan"
                                label="Alamat tersimpan"
                            >
                                {(control) => (
                                    <Select
                                        {...control}
                                        value={saved?.id ?? ''}
                                        onChange={({ target }) =>
                                            chooseSaved(
                                                usable.find(
                                                    ({ id }) =>
                                                        String(id) ===
                                                        target.value,
                                                ) ?? null,
                                            )
                                        }
                                    >
                                        {usable.map(({ id, label, place }) => (
                                            <option key={id} value={id}>
                                                {label}, {place.label}
                                            </option>
                                        ))}
                                        <option value="">Alamat lain</option>
                                    </Select>
                                )}
                            </Field>
                        )}
                        {input('name', 'Nama penerima', {
                            required: true,
                            maxLength: 100,
                            autoComplete: 'name',
                        })}
                        <div className="grid gap-4.5 md:grid-cols-2 md:gap-5">
                            {input('email', 'Email', {
                                type: 'email',
                                required: true,
                                autoComplete: 'email',
                                placeholder: 'nama@email.com',
                            })}
                            {input('phone', 'Nomor HP', {
                                type: 'tel',
                                required: true,
                                autoComplete: 'tel',
                                placeholder: '08',
                            })}
                        </div>
                        <p className="text-[0.9375rem] text-muted-foreground">
                            Email dipakai untuk kabar pesanan, nomor HP untuk
                            kurir.
                        </p>
                    </Section>
                    <Section title="Alamat">
                        <DestinationPicker
                            key={saved?.id ?? 'lain'}
                            value={place}
                            error={errors.destination}
                            onChange={(destination) => {
                                setPlace(destination);
                                void loadRates(destination);
                            }}
                        />
                        <Field
                            id="address"
                            label="Alamat lengkap"
                            error={errors.address}
                        >
                            {(control) => (
                                <textarea
                                    {...control}
                                    name="address"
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
                        {input(
                            'address_note',
                            'Patokan untuk kurir, boleh dikosongkan',
                            { maxLength: 200 },
                        )}
                    </Section>
                    <Section title="Pengiriman">
                        <CourierList
                            shipping={shipping}
                            chosen={form.data.courier}
                            onChoose={(key) => form.setData('courier', key)}
                            onRetry={() => void loadRates(place)}
                        />
                        {errors.courier && (
                            <p className="text-destructive">{errors.courier}</p>
                        )}
                    </Section>
                </Columns>
            </form>
        </div>
    );
}
