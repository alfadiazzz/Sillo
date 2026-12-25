import { Form, Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { BottleTile } from '@/components/shop/bottle';
import {
    button,
    Columns,
    MoneySummary,
    Notice,
    pageTitle,
    sectionTitle,
    Stepper,
    textLink,
} from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatMl, formatRupiah } from '@/lib/format';
import { cartMoney } from '@/lib/shop';
import type { CartData, CartLine, CartPack } from '@/lib/shop';
import { catalog, perfume as perfumePage } from '@/routes';
import { destroy, update } from '@/routes/cart';
import {
    destroy as removeVoucher,
    store as applyVoucher,
} from '@/routes/cart/voucher';
import { show as checkout } from '@/routes/checkout';
import { show as quiz } from '@/routes/quiz';

const rowClass = 'flex gap-3.5 border-t border-border py-4.5 md:gap-6 md:py-6';

function useBusy() {
    const [busy, setBusy] = useState(false);

    return {
        busy,
        options: {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
        },
    };
}

function Remove({ id, label }: { id: string; label: string }) {
    const { busy, options } = useBusy();

    return (
        <button
            type="button"
            disabled={busy}
            aria-label={`Hapus ${label}`}
            onClick={() => router.delete(destroy(id), options)}
            className={textLink}
        >
            Hapus
        </button>
    );
}

function Row({
    title,
    detail,
    price,
    unit,
    note,
    tile,
    children,
}: {
    title: ReactNode;
    detail: string;
    price: string;
    unit?: string;
    note?: string;
    tile: ReactNode;
    children: ReactNode;
}) {
    return (
        <li className={rowClass}>
            <div className="w-19 shrink-0 md:w-26">{tile}</div>
            <div className="min-w-0 flex-1">
                <div className="md:flex md:justify-between md:gap-4">
                    <h2 className="text-[1.375rem] leading-tight md:text-[1.75rem]">
                        {title}
                    </h2>
                    <p className="hidden font-medium md:block md:text-lg">
                        {price}
                    </p>
                </div>
                <p className="text-muted-foreground">{detail}</p>
                <p className="mt-1 font-medium md:hidden">{price}</p>
                {unit && (
                    <p className="hidden text-muted-foreground md:block">
                        {unit}
                    </p>
                )}
                {note && <p className="mt-2 text-destructive">{note}</p>}
                <div className="mt-3 flex items-center gap-4.5">{children}</div>
            </div>
        </li>
    );
}

function LineRow({ line }: { line: CartLine }) {
    const { busy, options } = useBusy();
    const label = `${line.name} ${formatMl(line.size)}`;
    const note = line.soldOut
        ? `Stoknya tidak cukup lagi untuk ${line.quantity} decant ${formatMl(line.size)}.${line.quantity > 1 ? ' Kurangi jumlahnya atau hapus.' : ' Hapus untuk melanjutkan.'}`
        : line.price !== line.seenPrice
          ? `Harganya berubah dari ${formatRupiah(line.seenPrice)} menjadi ${formatRupiah(line.price)} per decant.`
          : undefined;

    return (
        <Row
            tile={
                <BottleTile
                    name={line.name}
                    brand={line.brand}
                    color={line.color}
                    empty={line.soldOut}
                />
            }
            title={
                line.slug ? (
                    <Link
                        href={perfumePage(line.slug)}
                        className="underline-offset-4 hover:underline"
                    >
                        {line.name}
                    </Link>
                ) : (
                    line.name
                )
            }
            detail={[line.brand, formatMl(line.size)]
                .filter(Boolean)
                .join(', ')}
            price={
                line.soldOut
                    ? 'Stok kurang'
                    : formatRupiah(line.price * line.quantity)
            }
            unit={
                line.soldOut
                    ? undefined
                    : `${formatRupiah(line.price)} per decant`
            }
            note={note}
        >
            {!(line.soldOut && line.quantity === 1) && (
                <Stepper
                    value={line.quantity}
                    label={label}
                    disabled={busy}
                    onChange={(quantity) =>
                        router.patch(update(line.key), { quantity }, options)
                    }
                />
            )}
            <Remove id={line.key} label={label} />
        </Row>
    );
}

function PackRow({ pack }: { pack: CartPack }) {
    const note = pack.soldOut
        ? 'Salah satu parfum di paket ini habis. Hapus paketnya untuk melanjutkan.'
        : pack.price !== pack.seenTotal
          ? `Harganya berubah dari ${formatRupiah(pack.seenTotal)} menjadi ${formatRupiah(pack.price)}.`
          : undefined;

    return (
        <Row
            tile={
                <BottleTile
                    name="Paket coba"
                    brand="Sillo"
                    color={pack.perfumes[0]?.color ?? null}
                    empty={pack.soldOut}
                />
            }
            title={pack.name}
            detail={`5 decant 2 ml: ${pack.perfumes.map(({ name }) => name).join(', ')}`}
            price={pack.soldOut ? 'Habis' : formatRupiah(pack.price)}
            note={note}
        >
            <Remove id={pack.key} label={pack.name} />
        </Row>
    );
}

function VoucherBox({ cart }: { cart: CartData }) {
    const { busy, options } = useBusy();

    if (cart.voucher) {
        return (
            <div>
                <p className="font-medium">Voucher</p>
                <div className="flex items-center justify-between gap-4">
                    <p>
                        {cart.voucher.code}, {cart.voucher.label}
                    </p>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => router.delete(removeVoucher(), options)}
                        className={textLink}
                    >
                        Lepas
                    </button>
                </div>
                {cart.voucher.problem && (
                    <p className="text-destructive">
                        {cart.voucher.problem} Lepas vouchernya untuk
                        melanjutkan.
                    </p>
                )}
            </div>
        );
    }

    return (
        <Form {...applyVoucher.form()} options={{ preserveScroll: true }}>
            {({ errors, processing }) => (
                <>
                    <label htmlFor="voucher" className="font-medium">
                        Voucher
                    </label>
                    <div className="mt-1.5 flex gap-2.5">
                        <Input
                            id="voucher"
                            name="code"
                            required
                            maxLength={30}
                            autoComplete="off"
                            placeholder="Kode voucher"
                            aria-invalid={errors.code ? true : undefined}
                            aria-describedby={
                                errors.code ? 'voucher-salah' : undefined
                            }
                            className="h-12 uppercase placeholder:normal-case"
                        />
                        <button
                            type="submit"
                            disabled={processing}
                            className={button('line')}
                        >
                            Pakai
                        </button>
                    </div>
                    {errors.code && (
                        <p
                            id="voucher-salah"
                            role="alert"
                            className="mt-1.5 text-[0.9375rem] text-destructive"
                        >
                            {errors.code}
                        </p>
                    )}
                </>
            )}
        </Form>
    );
}

function Empty() {
    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-24 md:pt-10 md:pb-44`}>
            <Head title="Keranjang" />
            <h1 className={pageTitle}>Keranjang masih kosong</h1>
            <p className="mt-4 max-w-lg md:text-xl">
                Pilih parfum dari koleksi, atau jawab lima pertanyaan kalau
                belum tahu mau yang mana.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-6">
                <Link href={catalog()} className={button()}>
                    Lihat koleksi
                </Link>
                <Link href={quiz()} className={textLink}>
                    Bantu aku pilih
                </Link>
            </div>
        </div>
    );
}

export default function CartPage({ cart }: { cart: CartData }) {
    const { salesClosed, errors } = usePage().props;

    if (cart.lines.length + cart.packs.length === 0) {
        return <Empty />;
    }

    const changed =
        cart.soldOut ||
        cart.lines.some(({ price, seenPrice }) => price !== seenPrice) ||
        cart.packs.some(({ price, seenTotal }) => price !== seenTotal);
    const problem = cart.soldOut
        ? 'Hapus parfum yang stoknya kurang untuk melanjutkan.'
        : cart.voucher?.problem
          ? 'Lepas voucher yang tidak bisa dipakai untuk melanjutkan.'
          : null;

    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-16 md:pt-10 md:pb-28`}>
            <Head title="Keranjang" />
            <h1 className={pageTitle}>Keranjang</h1>
            <Columns
                className="mt-6 md:mt-12"
                aside={
                    salesClosed ? (
                        <>
                            <h2 className={sectionTitle}>Belum bisa memesan</h2>
                            <p className="mt-2.5">
                                Isi keranjangmu tetap tersimpan. Checkout
                                terbuka lagi saat penjualan dibuka.
                            </p>
                        </>
                    ) : (
                        <>
                            <VoucherBox cart={cart} />
                            <div className="my-5 border-t border-border" />
                            <MoneySummary money={cartMoney(cart)} />
                            <div className="mt-5">
                                {problem ? (
                                    <>
                                        <button
                                            type="button"
                                            disabled
                                            className={button('dark', 'w-full')}
                                        >
                                            Lanjut ke checkout
                                        </button>
                                        <p className="mt-3.5 text-[0.9375rem]">
                                            {problem}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <Link
                                            href={checkout()}
                                            className={button()}
                                        >
                                            Lanjut ke checkout
                                        </Link>
                                        <p className="mt-3.5 text-[0.9375rem] text-muted-foreground">
                                            Keranjang belum menahan stok. Stok
                                            ditahan setelah pesanan dibuat.
                                        </p>
                                    </>
                                )}
                            </div>
                        </>
                    )
                }
            >
                {(changed || errors.cart) && (
                    <Notice
                        error
                        role="alert"
                        title="Ada yang berubah sejak kamu memilih"
                        className="mb-6"
                    >
                        <p>
                            {errors.cart ??
                                'Periksa catatan merah di bawah sebelum lanjut.'}
                        </p>
                    </Notice>
                )}
                <ul className="border-b border-border">
                    {cart.lines.map((line) => (
                        <LineRow key={line.key} line={line} />
                    ))}
                    {cart.packs.map((pack) => (
                        <PackRow key={pack.key} pack={pack} />
                    ))}
                </ul>
                <Link href={catalog()} className={`mt-3 ${textLink}`}>
                    Tambah parfum lain
                </Link>
            </Columns>
        </div>
    );
}
