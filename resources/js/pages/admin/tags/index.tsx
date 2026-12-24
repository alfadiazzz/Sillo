import { Head, router, useForm, usePage } from '@inertiajs/react';
import Field from '@/components/field';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { destroy, index, store } from '@/routes/admin/tags';
import type { Tag } from '@/types';

const GROUPS = [
    { type: 'aroma', title: 'Aroma', example: 'Kayu' },
    { type: 'suasana', title: 'Suasana', example: 'Tenang' },
    { type: 'kegunaan', title: 'Dipakai untuk', example: 'Kerja' },
] as const;

export default function TagIndex({ tags }: { tags: Tag[] }) {
    const { errors } = usePage().props;

    return (
        <>
            <Head title="Tag" />
            <h1 className="text-4xl">Tag</h1>
            <p className="mt-2 mb-8 max-w-xl text-muted-foreground">
                Dipakai untuk filter katalog dan kuis. Tag yang masih dipakai
                parfum tidak bisa dihapus.
            </p>
            <InputError message={errors.tag} className="mb-6" />
            <div className="grid gap-12 md:grid-cols-3">
                {GROUPS.map((group) => (
                    <TagGroup
                        key={group.type}
                        {...group}
                        tags={tags.filter((tag) => tag.type === group.type)}
                    />
                ))}
            </div>
        </>
    );
}

function TagGroup({
    type,
    title,
    example,
    tags,
}: (typeof GROUPS)[number] & { tags: Tag[] }) {
    const form = useForm({ type, name: '' });

    return (
        <section className="space-y-5">
            <h2 className="text-2xl">{title}</h2>
            {tags.length === 0 ? (
                <p>Belum ada tag.</p>
            ) : (
                <ul className="border-t">
                    {tags.map((tag) => (
                        <li
                            key={tag.id}
                            className="flex min-h-14 items-center justify-between gap-3 border-b"
                        >
                            <span>
                                {tag.name}
                                <span className="block text-sm text-muted-foreground">
                                    {tag.perfumes_count
                                        ? `${tag.perfumes_count} parfum`
                                        : 'Belum dipakai'}
                                </span>
                            </span>
                            {!tag.perfumes_count && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    aria-label={`Hapus tag ${tag.name}`}
                                    onClick={() =>
                                        router.delete(destroy(tag.id), {
                                            preserveScroll: true,
                                        })
                                    }
                                >
                                    Hapus
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            <form
                className="space-y-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(store(), {
                        preserveScroll: true,
                        onSuccess: () => form.reset('name'),
                    });
                }}
            >
                <Field
                    id={`tag-${type}`}
                    label="Tag baru"
                    error={form.errors.name}
                >
                    {(props) => (
                        <Input
                            {...props}
                            required
                            placeholder={example}
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                        />
                    )}
                </Field>
                <Button
                    type="submit"
                    variant="outline"
                    disabled={form.processing}
                >
                    Tambah
                </Button>
            </form>
        </section>
    );
}

TagIndex.layout = { breadcrumbs: [{ title: 'Tag', href: index() }] };
