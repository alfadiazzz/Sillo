import { Head, Link } from '@inertiajs/react';
import PerfumeForm from '@/components/admin/perfume-form';
import PhotoManager from '@/components/admin/photo-manager';
import { Button } from '@/components/ui/button';
import { formatMl, SIZES } from '@/lib/format';
import { create as createBottle, show } from '@/routes/admin/bottles';
import { index, update } from '@/routes/admin/perfumes';
import { store as storeImage } from '@/routes/admin/perfumes/images';
import type {
    Bottle,
    PerfumeDetail,
    Photo,
    Tag,
    IngredientOption,
} from '@/types';

type Props = {
    perfume: PerfumeDetail;
    images: Photo[];
    bottles: Bottle[];
    available: Record<string, number>;
    tags: Tag[];
    ingredients: IngredientOption[];
};

export default function PerfumeEdit({
    perfume,
    images,
    bottles,
    available,
    tags,
    ingredients,
}: Props) {
    return (
        <>
            <Head title={perfume.name} />
            <h1 className="text-4xl">{perfume.name}</h1>
            <p className="mt-2 mb-10 text-muted-foreground">{perfume.brand}</p>

            <div className="space-y-14">
                <section className="space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <h2 className="text-2xl">Botol</h2>
                        <Button asChild variant="outline">
                            <Link href={createBottle(perfume.id)}>
                                Tambah botol
                            </Link>
                        </Button>
                    </div>
                    {bottles.length === 0 ? (
                        <p>
                            Belum ada botol, jadi parfum ini belum bisa dibeli.
                        </p>
                    ) : (
                        <>
                            <ul className="border-t">
                                {bottles.map((bottle) => (
                                    <BottleRow
                                        key={bottle.id}
                                        bottle={bottle}
                                    />
                                ))}
                            </ul>
                            <p>
                                Cukup untuk{' '}
                                {SIZES.map(
                                    (size) =>
                                        `${available[size]} decant ${formatMl(size)}`,
                                ).join(', atau ')}
                                .
                            </p>
                        </>
                    )}
                </section>

                <PhotoManager
                    title="Foto"
                    description="Pakai foto botol milikmu sendiri, dengan latar polos."
                    photos={images}
                    uploadUrl={storeImage.url(perfume.id)}
                />

                <section>
                    <h2 className="mb-6 text-2xl">Data parfum</h2>
                    <PerfumeForm
                        perfume={perfume}
                        tags={tags}
                        ingredients={ingredients}
                        action={update(perfume.id)}
                    />
                </section>
            </div>
        </>
    );
}

function BottleRow({ bottle }: { bottle: Bottle }) {
    return (
        <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b py-4">
            <Link
                href={show(bottle.id)}
                className="flex min-h-11 items-center underline underline-offset-4"
            >
                {bottle.batch_code
                    ? `Botol ${bottle.batch_code}`
                    : `Botol nomor ${bottle.id}`}
            </Link>
            <p>
                Sisa {formatMl(bottle.remaining)} dari{' '}
                {formatMl(bottle.initial_volume)}
                {bottle.reserved > 0 &&
                    `, ${formatMl(bottle.reserved)} dipesan`}
                {bottle.status === 'nonaktif' && ', nonaktif'}
            </p>
        </li>
    );
}

PerfumeEdit.layout = ({ perfume }: Props) => ({
    breadcrumbs: [
        { title: 'Parfum dan botol', href: index() },
        { title: perfume.name, href: update.url(perfume.id) },
    ],
});
