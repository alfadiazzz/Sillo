import { Head } from '@inertiajs/react';
import PerfumeForm from '@/components/admin/perfume-form';
import { create, index, store } from '@/routes/admin/perfumes';
import type { IngredientOption, Tag } from '@/types';

export default function PerfumeCreate({
    tags,
    ingredients,
}: {
    tags: Tag[];
    ingredients: IngredientOption[];
}) {
    return (
        <>
            <Head title="Tambah parfum" />
            <h1 className="mb-8 text-4xl">Tambah parfum</h1>
            <PerfumeForm
                tags={tags}
                ingredients={ingredients}
                action={store()}
            />
        </>
    );
}

PerfumeCreate.layout = {
    breadcrumbs: [
        { title: 'Parfum dan botol', href: index() },
        { title: 'Tambah parfum', href: create() },
    ],
};
