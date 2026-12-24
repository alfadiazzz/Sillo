import { Head, Link, useForm } from '@inertiajs/react';
import PhotoManager from '@/components/admin/photo-manager';
import Field, { controlClass } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDateTime, formatDelta, formatMl } from '@/lib/format';
import { adjust, show, update } from '@/routes/admin/bottles';
import { store as storeImage } from '@/routes/admin/bottles/images';
import { edit, index } from '@/routes/admin/perfumes';
import type { Bottle, Movement, Photo } from '@/types';

type Props = {
    bottle: Bottle;
    perfume: { id: number; name: string; brand: string };
    images: Photo[];
    movements: Movement[];
    pages: { previous: string | null; next: string | null };
};

const MOVEMENT_LABELS: Record<Movement['type'], string> = {
    masuk: 'Botol masuk',
    dipesan: 'Dipesan',
    dilepas: 'Pesanan dilepas',
    dituang: 'Dituang',
    koreksi: 'Koreksi',
};

export default function BottleShow({
    bottle,
    perfume,
    images,
    movements,
    pages,
}: Props) {
    const volumes = [
        ['Sisa', bottle.remaining],
        ['Dipesan', bottle.reserved],
        ['Bisa dijual', bottle.remaining - bottle.reserved],
        ['Isi awal', bottle.initial_volume],
    ] as const;

    return (
        <>
            <Head title={`Botol ${perfume.name}`} />
            <h1 className="text-4xl">
                {bottle.batch_code
                    ? `Botol ${bottle.batch_code}`
                    : `Botol nomor ${bottle.id}`}
            </h1>
            <p className="mt-2 mb-8 text-muted-foreground">
                {perfume.name}, {perfume.brand}
            </p>

            <div className="space-y-14">
                <dl className="grid grid-cols-2 border-t sm:grid-cols-4">
                    {volumes.map(([label, volume]) => (
                        <div key={label} className="border-b py-4">
                            <dt className="text-sm text-muted-foreground">
                                {label}
                            </dt>
                            <dd className="font-display text-2xl font-light">
                                {formatMl(volume)}
                            </dd>
                        </div>
                    ))}
                </dl>

                <div className="grid gap-14 md:grid-cols-2">
                    <AdjustForm bottle={bottle} />
                    <DetailForm bottle={bottle} />
                </div>

                <section className="space-y-5">
                    <h2 className="text-2xl">Riwayat</h2>
                    {movements.length === 0 ? (
                        <p>Belum ada riwayat.</p>
                    ) : (
                        <ol className="border-t">
                            {movements.map((movement) => (
                                <MovementRow
                                    key={movement.id}
                                    movement={movement}
                                />
                            ))}
                        </ol>
                    )}
                    <div className="flex gap-3">
                        {pages.previous && (
                            <Button asChild variant="outline" size="sm">
                                <Link href={pages.previous} preserveScroll>
                                    Lebih baru
                                </Link>
                            </Button>
                        )}
                        {pages.next && (
                            <Button asChild variant="outline" size="sm">
                                <Link href={pages.next} preserveScroll>
                                    Lebih lama
                                </Link>
                            </Button>
                        )}
                    </div>
                </section>

                <PhotoManager
                    title="Foto kode batch"
                    description="Foto kode di dasar botol atau kotaknya, supaya pembeli bisa mengecek."
                    photos={images}
                    uploadUrl={storeImage.url(bottle.id)}
                />
            </div>
        </>
    );
}

function AdjustForm({ bottle }: { bottle: Bottle }) {
    const form = useForm({ direction: 'kurang', amount: '', reason: '' });

    return (
        <form
            className="space-y-5"
            onSubmit={(event) => {
                event.preventDefault();
                form.submit(adjust(bottle.id), {
                    preserveScroll: true,
                    onSuccess: () => form.reset(),
                });
            }}
        >
            <h2 className="text-2xl">Koreksi stok</h2>
            <Field
                id="direction"
                label="Jenis koreksi"
                error={form.errors.direction}
            >
                {(props) => (
                    <select
                        {...props}
                        className={`${controlClass} h-11`}
                        value={form.data.direction}
                        onChange={(event) =>
                            form.setData('direction', event.target.value)
                        }
                    >
                        <option value="kurang">Kurangi sisa</option>
                        <option value="tambah">Tambah sisa</option>
                    </select>
                )}
            </Field>
            <Field id="amount" label="Jumlah (ml)" error={form.errors.amount}>
                {(props) => (
                    <Input
                        {...props}
                        required
                        inputMode="decimal"
                        placeholder="2,5"
                        value={form.data.amount}
                        onChange={(event) =>
                            form.setData('amount', event.target.value)
                        }
                    />
                )}
            </Field>
            <Field
                id="reason"
                label="Alasan"
                hint="Contoh: tumpah saat menuang, atau selisih ukur."
                error={form.errors.reason}
            >
                {(props) => (
                    <Input
                        {...props}
                        required
                        value={form.data.reason}
                        onChange={(event) =>
                            form.setData('reason', event.target.value)
                        }
                    />
                )}
            </Field>
            <Button type="submit" disabled={form.processing}>
                {form.processing ? 'Mencatat' : 'Catat koreksi'}
            </Button>
        </form>
    );
}

function DetailForm({ bottle }: { bottle: Bottle }) {
    const form = useForm({
        purchase_price: bottle.purchase_price.toString(),
        batch_code: bottle.batch_code ?? '',
        status: bottle.status as string,
    });

    return (
        <form
            className="space-y-5"
            onSubmit={(event) => {
                event.preventDefault();
                form.submit(update(bottle.id), { preserveScroll: true });
            }}
        >
            <h2 className="text-2xl">Data botol</h2>
            <Field
                id="purchase_price"
                label="Harga beli (rupiah)"
                error={form.errors.purchase_price}
            >
                {(props) => (
                    <Input
                        {...props}
                        required
                        inputMode="numeric"
                        value={form.data.purchase_price}
                        onChange={(event) =>
                            form.setData('purchase_price', event.target.value)
                        }
                    />
                )}
            </Field>
            <Field
                id="batch_code"
                label="Kode batch"
                error={form.errors.batch_code}
            >
                {(props) => (
                    <Input
                        {...props}
                        value={form.data.batch_code}
                        onChange={(event) =>
                            form.setData('batch_code', event.target.value)
                        }
                    />
                )}
            </Field>
            <Field
                id="status"
                label="Status"
                hint="Botol nonaktif tidak dijual, tetapi pesanan yang sudah masuk tetap memakainya."
                error={form.errors.status}
            >
                {(props) => (
                    <select
                        {...props}
                        className={`${controlClass} h-11`}
                        value={form.data.status}
                        onChange={(event) =>
                            form.setData('status', event.target.value)
                        }
                    >
                        <option value="aktif">Aktif</option>
                        <option value="nonaktif">Nonaktif</option>
                    </select>
                )}
            </Field>
            <Button type="submit" variant="outline" disabled={form.processing}>
                {form.processing ? 'Menyimpan' : 'Simpan data'}
            </Button>
        </form>
    );
}

function MovementRow({ movement }: { movement: Movement }) {
    const change =
        movement.type === 'dipesan' || movement.type === 'dilepas'
            ? `Dipesan ${formatDelta(movement.reserved_delta)}`
            : `Sisa ${formatDelta(movement.remaining_delta)}`;
    const details = [
        movement.reason,
        movement.order && `Pesanan ${movement.order}`,
        movement.user && `oleh ${movement.user}`,
    ].filter(Boolean);

    return (
        <li className="grid gap-x-6 border-b py-4 sm:grid-cols-[1fr_auto]">
            <div>
                <p>{MOVEMENT_LABELS[movement.type]}</p>
                {details.length > 0 && (
                    <p className="text-sm text-muted-foreground">
                        {details.join(', ')}
                    </p>
                )}
                <p className="text-sm text-muted-foreground">
                    <time dateTime={movement.created_at}>
                        {formatDateTime(movement.created_at)} WIB
                    </time>
                </p>
            </div>
            <div className="sm:text-right">
                <p>{change}</p>
                <p className="text-sm text-muted-foreground">
                    Menjadi {formatMl(movement.remaining_after)}
                    {movement.reserved_after > 0 &&
                        `, ${formatMl(movement.reserved_after)} dipesan`}
                </p>
            </div>
        </li>
    );
}

BottleShow.layout = ({ bottle, perfume }: Props) => ({
    breadcrumbs: [
        { title: 'Parfum dan botol', href: index() },
        { title: perfume.name, href: edit(perfume.id) },
        { title: 'Botol', href: show(bottle.id) },
    ],
});
