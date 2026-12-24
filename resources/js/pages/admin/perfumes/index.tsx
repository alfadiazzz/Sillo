import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { formatMl, SIZES } from '@/lib/format';
import { create, edit, index } from '@/routes/admin/perfumes';

type Row = {
    id: number;
    name: string;
    brand: string;
    is_visible: boolean;
    bottles_count: number;
    remaining: number;
    available: Record<string, number>;
    prices: Record<string, number>;
};

export default function PerfumeIndex({ perfumes }: { perfumes: Row[] }) {
    return (
        <>
            <Head title="Parfum dan botol" />
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-4xl">Parfum dan botol</h1>
                <Button asChild>
                    <Link href={create()}>Tambah parfum</Link>
                </Button>
            </div>

            {perfumes.length === 0 ? (
                <div className="space-y-2 bg-muted p-8">
                    <h2 className="text-2xl">Belum ada parfum</h2>
                    <p>
                        Tambahkan parfum pertamamu, lalu isi foto dan botolnya.
                    </p>
                </div>
            ) : (
                <ul className="border-t">
                    {perfumes.map((perfume) => (
                        <li
                            key={perfume.id}
                            className="grid gap-x-6 gap-y-3 border-b py-5 md:grid-cols-[1fr_16rem_9rem] md:items-center"
                        >
                            <div>
                                <Link
                                    href={edit(perfume.id)}
                                    className="font-display text-xl underline-offset-4 hover:underline"
                                >
                                    {perfume.name}
                                </Link>
                                <p className="text-sm text-muted-foreground">
                                    {perfume.brand},{' '}
                                    {perfume.is_visible
                                        ? 'tampil di toko'
                                        : 'disembunyikan'}
                                </p>
                            </div>
                            <dl className="flex gap-6">
                                {SIZES.map((size) => (
                                    <div key={size}>
                                        <dt className="text-sm text-muted-foreground">
                                            {formatMl(size)}
                                        </dt>
                                        <dd>
                                            {!perfume.prices[size]
                                                ? 'Tidak dijual'
                                                : perfume.available[size] ||
                                                  'Habis'}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <p className="text-sm md:text-right">
                                {perfume.bottles_count === 0
                                    ? 'Belum ada botol'
                                    : `Sisa ${formatMl(perfume.remaining)} di ${perfume.bottles_count} botol`}
                            </p>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

PerfumeIndex.layout = {
    breadcrumbs: [{ title: 'Parfum dan botol', href: index() }],
};
