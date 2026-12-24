import { Head, useForm } from '@inertiajs/react';
import Field from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { create, store } from '@/routes/admin/bottles';
import { edit, index } from '@/routes/admin/perfumes';

type Props = { perfume: { id: number; name: string; brand: string } };

const FIELDS = [
    [
        'initial_volume',
        'Isi awal (ml)',
        'Ukuran botol saat baru, misalnya 100.',
    ],
    [
        'remaining',
        'Sisa sekarang (ml)',
        'Boleh satu angka di belakang koma, misalnya 52,5.',
    ],
    [
        'purchase_price',
        'Harga beli (rupiah)',
        'Harga botol utuh, tanpa titik. Dipakai untuk menghitung untung.',
    ],
    [
        'batch_code',
        'Kode batch',
        'Tercetak di dasar botol atau kotaknya. Boleh kosong.',
    ],
] as const;

export default function BottleCreate({ perfume }: Props) {
    const form = useForm({
        initial_volume: '',
        remaining: '',
        purchase_price: '',
        batch_code: '',
    });

    return (
        <>
            <Head title="Tambah botol" />
            <h1 className="text-4xl">Tambah botol</h1>
            <p className="mt-2 mb-8 text-muted-foreground">
                {perfume.name}, {perfume.brand}
            </p>
            <form
                className="max-w-md space-y-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(store(perfume.id));
                }}
            >
                {FIELDS.map(([key, label, hint]) => (
                    <Field
                        key={key}
                        id={key}
                        label={label}
                        hint={hint}
                        error={form.errors[key]}
                    >
                        {(props) => (
                            <Input
                                {...props}
                                required={key !== 'batch_code'}
                                inputMode={
                                    key === 'batch_code'
                                        ? 'text'
                                        : key === 'purchase_price'
                                          ? 'numeric'
                                          : 'decimal'
                                }
                                value={form.data[key]}
                                onChange={(event) =>
                                    form.setData(key, event.target.value)
                                }
                            />
                        )}
                    </Field>
                ))}
                <p className="text-sm text-muted-foreground">
                    Isi awal tidak bisa diubah setelah disimpan. Sisa hanya
                    berubah lewat koreksi yang punya alasan.
                </p>
                <Button type="submit" disabled={form.processing}>
                    {form.processing ? 'Menyimpan' : 'Simpan botol'}
                </Button>
            </form>
        </>
    );
}

BottleCreate.layout = ({ perfume }: Props) => ({
    breadcrumbs: [
        { title: 'Parfum dan botol', href: index() },
        { title: perfume.name, href: edit(perfume.id) },
        { title: 'Tambah botol', href: create(perfume.id) },
    ],
});
