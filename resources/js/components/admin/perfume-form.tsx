import { useForm } from '@inertiajs/react';
import Field, { controlClass } from '@/components/field';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMl, SIZES } from '@/lib/format';
import type { IngredientOption, PerfumeDetail, Tag } from '@/types';

const TAG_TYPES = [
    { type: 'aroma', label: 'Aroma' },
    { type: 'suasana', label: 'Suasana' },
    { type: 'kegunaan', label: 'Dipakai untuk' },
] as const;

type TextKey =
    | 'name'
    | 'brand'
    | 'tagline'
    | 'concentration'
    | 'release_year'
    | 'top_notes'
    | 'middle_notes'
    | 'base_notes'
    | 'best_for'
    | 'longevity'
    | 'official_video_url'
    | 'notes_source_url'
    | 'scene_color';

type FormData = Record<TextKey, string> & {
    gender: string;
    impression: string;
    is_visible: boolean;
    prices: Record<string, string>;
    tags: number[];
    scene_ingredients: string[];
};

function initialData(perfume?: PerfumeDetail): FormData {
    return {
        name: perfume?.name ?? '',
        brand: perfume?.brand ?? '',
        tagline: perfume?.tagline ?? '',
        gender: perfume?.gender ?? 'unisex',
        concentration: perfume?.concentration ?? '',
        release_year: perfume?.release_year?.toString() ?? '',
        top_notes: perfume?.top_notes ?? '',
        middle_notes: perfume?.middle_notes ?? '',
        base_notes: perfume?.base_notes ?? '',
        impression: perfume?.impression ?? '',
        best_for: perfume?.best_for ?? '',
        longevity: perfume?.longevity ?? '',
        official_video_url: perfume?.official_video_url ?? '',
        notes_source_url: perfume?.notes_source_url ?? '',
        is_visible: perfume?.is_visible ?? false,
        prices: Object.fromEntries(
            SIZES.map((size) => [
                size,
                perfume?.prices[size]?.toString() ?? '',
            ]),
        ),
        tags: perfume?.tags ?? [],
        scene_color: perfume?.scene_color ?? '',
        scene_ingredients: perfume?.scene_ingredients ?? [],
    };
}

export default function PerfumeForm({
    perfume,
    tags,
    ingredients,
    action,
}: {
    perfume?: PerfumeDetail;
    tags: Tag[];
    ingredients: IngredientOption[];
    action: { url: string; method: 'post' | 'put' };
}) {
    const form = useForm<FormData>(initialData(perfume));
    const errors = form.errors as Record<string, string | undefined>;

    const text = (
        key: TextKey,
        label: string,
        hint?: string,
        extra?: React.ComponentProps<typeof Input>,
    ) => (
        <Field id={key} label={label} hint={hint} error={errors[key]}>
            {(props) => (
                <Input
                    {...props}
                    {...extra}
                    value={form.data[key]}
                    onChange={(event) =>
                        form.setData((data) => ({
                            ...data,
                            [key]: event.target.value,
                        }))
                    }
                />
            )}
        </Field>
    );

    const toggleTag = (id: number, checked: boolean) =>
        form.setData((data) => ({
            ...data,
            tags: checked
                ? [...data.tags, id]
                : data.tags.filter((tag) => tag !== id),
        }));

    return (
        <form
            className="space-y-10"
            onSubmit={(event) => {
                event.preventDefault();
                form.submit(action.method, action.url, {
                    preserveScroll: true,
                });
            }}
        >
            <section className="grid gap-6 sm:grid-cols-2">
                {text('name', 'Nama parfum', undefined, { required: true })}
                {text('brand', 'Merek', undefined, { required: true })}
                <div className="sm:col-span-2">
                    {text(
                        'tagline',
                        'Karakter dalam satu kalimat',
                        'Contoh: Kayu hangat yang tenang.',
                    )}
                </div>
                <Field id="gender" label="Gender" error={errors.gender}>
                    {(props) => (
                        <select
                            {...props}
                            className={`${controlClass} h-11`}
                            value={form.data.gender}
                            onChange={(event) =>
                                form.setData('gender', event.target.value)
                            }
                        >
                            <option value="unisex">Unisex</option>
                            <option value="wanita">Wanita</option>
                            <option value="pria">Pria</option>
                        </select>
                    )}
                </Field>
                {text('concentration', 'Konsentrasi', 'Contoh: Eau de Parfum.')}
                {text('release_year', 'Tahun rilis', undefined, {
                    inputMode: 'numeric',
                })}
            </section>

            <fieldset className="space-y-5">
                <legend className="font-display text-2xl font-light">
                    Harga per ukuran
                </legend>
                <p className="text-muted-foreground">
                    Dalam rupiah, tanpa titik. Kosongkan ukuran yang tidak
                    dijual.
                </p>
                <div className="grid gap-6 sm:grid-cols-3">
                    {SIZES.map((size) => (
                        <Field
                            key={size}
                            id={`harga-${size}`}
                            label={formatMl(size)}
                            error={errors[`prices.${size}`]}
                        >
                            {(props) => (
                                <Input
                                    {...props}
                                    inputMode="numeric"
                                    placeholder="85000"
                                    value={form.data.prices[size]}
                                    onChange={(event) =>
                                        form.setData((data) => ({
                                            ...data,
                                            prices: {
                                                ...data.prices,
                                                [size]: event.target.value,
                                            },
                                        }))
                                    }
                                />
                            )}
                        </Field>
                    ))}
                </div>
                <InputError message={errors.prices} />
            </fieldset>

            <section className="space-y-6">
                <h2 className="text-2xl">Aroma dan kesan</h2>
                <div className="grid gap-6 sm:grid-cols-3">
                    {text('top_notes', 'Top notes', 'Tercium pertama.')}
                    {text('middle_notes', 'Middle notes', 'Inti parfumnya.')}
                    {text('base_notes', 'Base notes', 'Tertinggal terlama.')}
                </div>
                <Field
                    id="impression"
                    label="Kesan pemilik parfum"
                    hint="Rangkuman ulasan pembeli di Shopee dan Tokopedia. Di toko, sumbernya ditulis otomatis di bawah kesan ini."
                    error={errors.impression}
                >
                    {(props) => (
                        <textarea
                            {...props}
                            rows={4}
                            className={controlClass}
                            value={form.data.impression}
                            onChange={(event) =>
                                form.setData('impression', event.target.value)
                            }
                        />
                    )}
                </Field>
                <div className="grid gap-6 sm:grid-cols-2">
                    {text('best_for', 'Cocok dipakai kapan')}
                    {text(
                        'longevity',
                        'Ketahanan menurut pembeli',
                        'Di toko ditambah kalimat "Di kulitmu bisa berbeda."',
                    )}
                    {text(
                        'official_video_url',
                        'Video resmi dari merek',
                        'Tautan TikTok atau YouTube. Boleh kosong.',
                        { type: 'url' },
                    )}
                    {text(
                        'notes_source_url',
                        'Sumber notes',
                        'Halaman merek tempat notes diambil. Boleh kosong.',
                        { type: 'url' },
                    )}
                </div>
            </section>

            <section className="space-y-6">
                <h2 className="text-2xl">Tag</h2>
                {tags.length === 0 && (
                    <p>Belum ada tag. Tambahkan lewat menu Tag.</p>
                )}
                {TAG_TYPES.map(({ type, label }) => {
                    const options = tags.filter((tag) => tag.type === type);

                    return options.length === 0 ? null : (
                        <fieldset key={type}>
                            <legend className="mb-1 text-sm font-medium">
                                {label}
                            </legend>
                            <div className="flex flex-wrap gap-x-6">
                                {options.map((tag) => (
                                    <CheckboxRow
                                        key={tag.id}
                                        id={`tag-${tag.id}`}
                                        label={tag.name}
                                        checked={form.data.tags.includes(
                                            tag.id,
                                        )}
                                        onChange={(checked) =>
                                            toggleTag(tag.id, checked)
                                        }
                                    />
                                ))}
                            </div>
                        </fieldset>
                    );
                })}
                <InputError message={errors.tags} />
            </section>

            <section className="space-y-6">
                <h2 className="text-2xl">Adegan beranda</h2>
                <p className="text-muted-foreground">
                    Beranda menampilkan sampai tiga parfum yang warnanya diisi
                    di sini, tampil di toko, dan stoknya ada.
                </p>
                <div className="grid gap-6 sm:grid-cols-3">
                    {text(
                        'scene_color',
                        'Warna cairan',
                        'Contoh: #c6a15b. Kosongkan jika tidak ditampilkan.',
                        { placeholder: '#c6a15b', maxLength: 7 },
                    )}
                </div>
                <fieldset>
                    <legend className="mb-1 text-sm font-medium">
                        Bahan yang melayang di sekitar botol
                    </legend>
                    <p className="text-sm text-muted-foreground">
                        Pilih yang memang ada di notes parfumnya. Bahan lain
                        belum punya model 3D.
                    </p>
                    <div className="flex flex-wrap gap-x-6">
                        {ingredients.map(({ value, label }) => (
                            <CheckboxRow
                                key={value}
                                id={`bahan-${value}`}
                                label={label}
                                checked={form.data.scene_ingredients.includes(
                                    value,
                                )}
                                onChange={(checked) =>
                                    form.setData((data) => ({
                                        ...data,
                                        scene_ingredients: checked
                                            ? [...data.scene_ingredients, value]
                                            : data.scene_ingredients.filter(
                                                  (item) => item !== value,
                                              ),
                                    }))
                                }
                            />
                        ))}
                    </div>
                    <InputError message={errors.scene_ingredients} />
                </fieldset>
            </section>

            <div className="space-y-4 border-t pt-6">
                <CheckboxRow
                    id="is_visible"
                    label="Tampilkan di toko"
                    checked={form.data.is_visible}
                    onChange={(checked) => form.setData('is_visible', checked)}
                />
                <InputError message={errors.is_visible} />
                <Button type="submit" disabled={form.processing}>
                    {form.processing ? 'Menyimpan' : 'Simpan parfum'}
                </Button>
                {form.hasErrors && (
                    <p role="alert" className="text-sm text-destructive">
                        Belum tersimpan. Periksa isian yang ditandai.
                    </p>
                )}
            </div>
        </form>
    );
}

function CheckboxRow({
    id,
    label,
    checked,
    onChange,
}: {
    id: string;
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <div className="flex min-h-11 items-center gap-3">
            <Checkbox
                id={id}
                className="size-5"
                checked={checked}
                onCheckedChange={(value) => onChange(value === true)}
            />
            <Label htmlFor={id} className="py-2 text-base font-normal">
                {label}
            </Label>
        </div>
    );
}
