import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { toast } from 'sonner';
import {
    adminHeading,
    AdminTitle,
    digits,
    Select,
} from '@/components/admin/ui';
import Field, { controlClass } from '@/components/field';
import { BottleTile } from '@/components/shop/bottle';
import { button, Notice, textLink } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { useClipboard } from '@/hooks/use-clipboard';
import { formatDateTime, formatMl, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import { labels } from '@/routes/admin';
import {
    index,
    needsRefund,
    note,
    refund,
    ship,
    show,
} from '@/routes/admin/orders';

type Order = {
    number: string;
    status: string;
    label: string;
    created_at: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    address_note: string | null;
    destination_label: string;
    courier: string;
    courier_name: string;
    weight: number;
    items_total: number;
    pack_discount: number;
    voucher_discount: number;
    voucher_code: string | null;
    shipping_cost: number;
    total: number;
    payment_fee: number;
    admin_note: string | null;
    method: string | null;
    items: {
        id: number;
        name: string;
        brand: string;
        color: string | null;
        size: number;
        quantity: number;
        pack: number | null;
        total: number;
        poured: number;
        held: number;
        bottles: string[];
    }[];
    payment: {
        refund_amount: number | null;
        refund_reference: string | null;
        refunded_at: string | null;
        transaction_id: string | null;
    } | null;
    shipment: { courier: string; tracking_number: string } | null;
    history: { id: number; text: string; by: string | null; at: string }[];
    profit: { goods: number; cost: number; fee: number; total: number } | null;
};

type Props = {
    order: Order;
    couriers: Record<string, string>;
    midtransUrl: string;
};

const minus = (amount: number) =>
    amount < 0 ? `-${formatRupiah(-amount)}` : formatRupiah(amount);

export default function OrderShow({ order, couriers, midtransUrl }: Props) {
    const { errors } = usePage().props;
    const shippable = ['dituang', 'dikirim'].includes(order.status);

    return (
        <>
            <Head title={order.number} />
            <AdminTitle
                title={order.number}
                sub={formatDateTime(order.created_at)}
            >
                {order.items.some((item) => item.held > 0) && (
                    <Link
                        href={labels({ query: { pesanan: order.number } })}
                        className={button('line')}
                    >
                        Cetak label
                    </Link>
                )}
            </AdminTitle>
            {errors.status && (
                <Notice
                    title={errors.status}
                    error
                    role="alert"
                    className="mb-8"
                />
            )}
            <div className="grid items-start gap-9 lg:grid-cols-[1fr_18.75rem] lg:gap-14 xl:gap-18">
                <Summary order={order} />
                <div className="min-w-0 space-y-9 md:space-y-12 lg:row-start-1">
                    {order.status === 'perlu_refund' && (
                        <Notice title="Uang pembeli perlu dikembalikan" error>
                            {order.history[0]?.text}
                        </Notice>
                    )}
                    <Items order={order} />
                    {order.status === 'perlu_refund' && (
                        <Refund order={order} midtransUrl={midtransUrl} />
                    )}
                    {shippable && <Ship order={order} couriers={couriers} />}
                    <Note order={order} />
                    <section>
                        <h2 className={adminHeading}>Riwayat</h2>
                        <ol className="mt-3.5">
                            {order.history.map((change) => (
                                <li
                                    key={change.id}
                                    className="flex flex-wrap justify-between gap-x-6 border-t py-4"
                                >
                                    <span>
                                        {change.text}
                                        {change.by && (
                                            <span className="text-muted-foreground">
                                                , oleh {change.by}
                                            </span>
                                        )}
                                    </span>
                                    <span className="text-muted-foreground">
                                        {formatDateTime(change.at)}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </section>
                    {['dibayar', 'dituang', 'dikirim'].includes(
                        order.status,
                    ) && <CannotFulfil order={order} />}
                </div>
            </div>
        </>
    );
}

function Summary({ order }: { order: Order }) {
    const [, copy] = useClipboard();
    const block = 'mt-5 border-t pt-4.5';
    const line = (label: string, value: string, bold = false) => (
        <div
            className={cn(
                'mt-1.5 flex justify-between gap-4',
                bold && 'font-medium',
            )}
        >
            <dt>{label}</dt>
            <dd className="text-right">{value}</dd>
        </div>
    );
    const address = [
        order.name,
        order.phone,
        order.address,
        order.address_note,
        order.destination_label,
    ]
        .filter(Boolean)
        .join('\n');

    return (
        <aside className="rounded-md bg-muted p-5 md:p-6">
            <p className="text-muted-foreground">Status</p>
            <p
                className={cn(
                    'font-display text-3xl font-light',
                    order.status === 'perlu_refund' && 'text-destructive',
                )}
            >
                {order.label}
            </p>
            <div className={block}>
                <h2 className="font-sans font-medium">Penerima</h2>
                <p>{order.name}</p>
                <p>{order.phone}</p>
                <p className="break-words">{order.email}</p>
                <p className="mt-2 whitespace-pre-line">
                    {order.address}
                    {'\n'}
                    {order.destination_label}
                </p>
                {order.address_note && (
                    <p className="mt-2">Catatan: {order.address_note}</p>
                )}
                <button
                    type="button"
                    className={textLink}
                    onClick={async () => {
                        if (await copy(address)) {
                            toast.success('Alamat disalin.');
                        } else {
                            toast.error('Alamat gagal disalin.');
                        }
                    }}
                >
                    Salin alamat
                </button>
            </div>
            <section className={block}>
                <h2 className="font-sans font-medium">Uang</h2>
                <dl>
                    {line('Barang', formatRupiah(order.items_total))}
                    {order.pack_discount > 0 &&
                        line('Diskon paket', minus(-order.pack_discount))}
                    {order.voucher_discount > 0 &&
                        line(
                            `Voucher ${order.voucher_code}`,
                            minus(-order.voucher_discount),
                        )}
                    {line(
                        `Ongkir, ${order.courier_name}`,
                        formatRupiah(order.shipping_cost),
                    )}
                    {line(
                        order.method ? `Total, ${order.method}` : 'Total',
                        formatRupiah(order.total),
                        true,
                    )}
                    {order.payment?.refunded_at &&
                        line(
                            `Dikembalikan, ${order.payment.refund_reference}`,
                            formatRupiah(order.payment.refund_amount ?? 0),
                        )}
                    <p className="mt-2 text-[0.9375rem] text-muted-foreground">
                        Berat paket {order.weight} gram
                    </p>
                </dl>
            </section>
            {order.profit && (
                <section className={block}>
                    <h2 className="font-sans font-medium">
                        Untung pesanan ini
                    </h2>
                    <dl>
                        {line(
                            'Barang setelah diskon',
                            formatRupiah(order.profit.goods),
                        )}
                        {line('Modal decant', minus(-order.profit.cost))}
                        {line('Biaya bayar', minus(-order.profit.fee))}
                        <div
                            className={cn(
                                'mt-2 flex justify-between font-medium',
                                order.profit.total < 0 && 'text-destructive',
                            )}
                        >
                            <dt>
                                {order.profit.total < 0 ? 'Rugi' : 'Untung'}
                            </dt>
                            <dd>{minus(order.profit.total)}</dd>
                        </div>
                    </dl>
                </section>
            )}
        </aside>
    );
}

function Items({ order }: { order: Order }) {
    return (
        <section>
            <h2 className={adminHeading}>Isi pesanan</h2>
            <ul className="mt-3.5">
                {order.items.map((item) => (
                    <li
                        key={item.id}
                        className="grid gap-x-6 gap-y-2 border-t py-4 sm:grid-cols-[1fr_8.5rem_6rem] sm:items-center"
                    >
                        <div className="flex items-center gap-3.5">
                            <BottleTile
                                name={item.name}
                                brand={item.brand}
                                color={item.color}
                                empty={false}
                                className="w-12 shrink-0"
                            />
                            <div>
                                <p className="font-medium">
                                    {item.name}, {formatMl(item.size)}
                                </p>
                                <p className="text-[0.9375rem] text-muted-foreground">
                                    {item.quantity} decant
                                    {item.pack && `, paket coba ${item.pack}`}
                                    {item.held > 0
                                        ? `, dari botol ${item.bottles.join(' dan ')}`
                                        : ', stok dilepas'}
                                </p>
                            </div>
                        </div>
                        <p>
                            {item.held === 0
                                ? 'Tidak dituang'
                                : item.poured === item.held
                                  ? 'Sudah dituang'
                                  : item.poured > 0
                                    ? `${item.poured} dari ${item.held} dituang`
                                    : 'Belum dituang'}
                        </p>
                        <p className="sm:text-right">
                            {formatRupiah(item.total)}
                        </p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Ship({
    order,
    couriers,
}: {
    order: Order;
    couriers: Props['couriers'];
}) {
    const sent = order.status === 'dikirim';
    const form = useForm({
        courier: order.shipment?.courier ?? order.courier,
        tracking_number: order.shipment?.tracking_number ?? '',
    });

    return (
        <section>
            <h2 className={adminHeading}>
                {sent ? 'Nomor resi' : 'Kirim paket'}
            </h2>
            <form
                className="mt-3.5"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(ship(order.number), { preserveScroll: true });
                }}
            >
                <div className="grid gap-4.5 sm:grid-cols-2">
                    <Field
                        id="courier"
                        label="Kurir"
                        error={form.errors.courier}
                    >
                        {(props) => (
                            <Select
                                {...props}
                                value={form.data.courier}
                                onChange={(event) =>
                                    form.setData('courier', event.target.value)
                                }
                            >
                                {Object.entries(couriers).map(([key, name]) => (
                                    <option key={key} value={key}>
                                        {name}
                                    </option>
                                ))}
                            </Select>
                        )}
                    </Field>
                    <Field
                        id="tracking_number"
                        label="Nomor resi"
                        error={form.errors.tracking_number}
                    >
                        {(props) => (
                            <Input
                                {...props}
                                required
                                autoComplete="off"
                                placeholder="Salin dari struk kurir"
                                className="h-12"
                                value={form.data.tracking_number}
                                onChange={(event) =>
                                    form.setData(
                                        'tracking_number',
                                        event.target.value.trim(),
                                    )
                                }
                            />
                        )}
                    </Field>
                </div>
                <p className="mt-2.5 text-muted-foreground">
                    {sent
                        ? 'Perbaiki kalau salah ketik. Pembeli tidak menerima email lagi.'
                        : 'Setelah disimpan, statusnya menjadi Dikirim dan pembeli menerima email.'}
                </p>
                <button
                    type="submit"
                    disabled={form.processing}
                    className={button(sent ? 'line' : 'dark', 'mt-4.5')}
                >
                    {sent ? 'Simpan resi' : 'Simpan dan kabari pembeli'}
                </button>
            </form>
        </section>
    );
}

function Refund({ order, midtransUrl }: { order: Order; midtransUrl: string }) {
    const form = useForm({ amount: String(order.total), reference: '' });

    return (
        <section>
            <h2 className={adminHeading}>Catat pengembalian</h2>
            <ol className="mt-2.5 mb-4.5 list-inside list-decimal">
                <li>
                    Kembalikan {formatRupiah(order.total)} di dashboard Midtrans
                    {order.payment?.transaction_id &&
                        `, transaksi ${order.payment.transaction_id}`}
                    .
                </li>
                <li>
                    Tulis nomor referensinya di sini. Pembeli langsung menerima
                    email.
                </li>
            </ol>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(refund(order.number), { preserveScroll: true });
                }}
            >
                <div className="grid gap-4.5 sm:grid-cols-2">
                    <Field
                        id="amount"
                        label="Jumlah (rupiah)"
                        error={form.errors.amount}
                    >
                        {(props) => (
                            <Input
                                {...props}
                                required
                                inputMode="numeric"
                                className="h-12"
                                value={form.data.amount}
                                onChange={(event) =>
                                    form.setData(
                                        'amount',
                                        digits(event.target.value),
                                    )
                                }
                            />
                        )}
                    </Field>
                    <Field
                        id="reference"
                        label="Nomor referensi Midtrans"
                        error={form.errors.reference}
                    >
                        {(props) => (
                            <Input
                                {...props}
                                required
                                autoComplete="off"
                                className="h-12"
                                value={form.data.reference}
                                onChange={(event) =>
                                    form.setData(
                                        'reference',
                                        event.target.value,
                                    )
                                }
                            />
                        )}
                    </Field>
                </div>
                <div className="mt-4.5 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={button()}
                    >
                        Tandai sudah dikembalikan
                    </button>
                    <a
                        href={midtransUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={textLink}
                    >
                        Buka Midtrans
                    </a>
                </div>
            </form>
        </section>
    );
}

function Note({ order }: { order: Order }) {
    const form = useForm({ admin_note: order.admin_note ?? '' });

    return (
        <section>
            <h2 className={adminHeading}>Catatan untukmu sendiri</h2>
            <form
                className="mt-3.5"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(note(order.number), { preserveScroll: true });
                }}
            >
                <Field
                    id="admin_note"
                    label="Tidak terlihat pembeli"
                    error={form.errors.admin_note}
                >
                    {(props) => (
                        <textarea
                            {...props}
                            rows={3}
                            maxLength={2000}
                            placeholder="Misalnya: minta dibungkus kado"
                            className={controlClass}
                            value={form.data.admin_note}
                            onChange={(event) =>
                                form.setData('admin_note', event.target.value)
                            }
                        />
                    )}
                </Field>
                <button
                    type="submit"
                    disabled={form.processing}
                    className={button('line', 'mt-3.5')}
                >
                    Simpan catatan
                </button>
            </form>
        </section>
    );
}

function CannotFulfil({ order }: { order: Order }) {
    const form = useForm({ reason: '' });

    return (
        <details className="border-t pt-2">
            <summary className="flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">
                Pesanan ini tidak bisa dipenuhi
            </summary>
            <form
                className="mt-3 max-w-120"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(needsRefund(order.number), {
                        preserveScroll: true,
                    });
                }}
            >
                <Field
                    id="reason"
                    label="Alasannya"
                    hint="Status menjadi Perlu refund. Decant yang belum dituang dikembalikan ke stok."
                    error={form.errors.reason}
                >
                    {(props) => (
                        <Input
                            {...props}
                            required
                            maxLength={200}
                            placeholder="Misalnya: botolnya pecah"
                            className="h-12"
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                        />
                    )}
                </Field>
                <button
                    type="submit"
                    disabled={form.processing}
                    className={button('line', 'mt-3.5')}
                >
                    Tandai perlu refund
                </button>
            </form>
        </details>
    );
}

OrderShow.layout = ({ order }: Props) => ({
    breadcrumbs: [
        { title: 'Pesanan', href: index() },
        { title: order.number, href: show(order.number) },
    ],
});
