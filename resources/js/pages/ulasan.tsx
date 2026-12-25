import { Form, Head, Link } from '@inertiajs/react';
import Field, { controlClass } from '@/components/field';
import { BottleTile } from '@/components/shop/bottle';
import { button, textLink } from '@/components/shop/ui';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { formatDate, formatMl } from '@/lib/format';
import { show } from '@/routes/orders';
import { store } from '@/routes/orders/reviews';

export default function WriteReview({
    order,
    perfume,
    name,
}: {
    order: { number: string; created_at: string };
    perfume: {
        slug: string;
        name: string;
        brand: string;
        color: string | null;
        sizes: number[];
    };
    name: string;
}) {
    return (
        <div
            className={`${SHOP_CONTAINER} pt-2 pb-18 md:pt-10 md:pb-32 lg:grid lg:grid-cols-[33.75rem_minmax(0,40rem)] lg:gap-16 xl:gap-23.5`}
        >
            <Head title={`Ulasan ${perfume.name}`} />
            <BottleTile
                name={perfume.name}
                brand={perfume.brand}
                color={perfume.color}
                empty={false}
                className="aspect-[540/618] rounded-[25px]"
            />
            <div className="mt-6 lg:mt-0">
                <h1 className="text-4xl leading-[1.08] text-balance md:text-[3.25rem]">
                    Bagaimana {perfume.name}?
                </h1>
                <p className="mt-2 text-muted-foreground">
                    {perfume.brand}, {perfume.sizes.map(formatMl).join(' dan ')}
                    . Dibeli {formatDate(order.created_at)}.
                </p>
                <Form
                    {...store.form({
                        order: order.number,
                        perfume: perfume.slug,
                    })}
                    className="mt-7 md:mt-8"
                >
                    {({ errors, processing }) => (
                        <>
                            <fieldset
                                aria-describedby={
                                    errors.rating ? 'nilai-salah' : undefined
                                }
                            >
                                <legend className="font-medium">
                                    Seberapa suka kamu?
                                </legend>
                                <div className="mt-2 flex gap-2">
                                    {[1, 2, 3, 4, 5].map((rating) => (
                                        <label
                                            key={rating}
                                            className="flex h-13 flex-1 cursor-pointer items-center justify-center rounded-md border border-input text-lg transition-colors hover:border-foreground has-checked:border-foreground has-checked:bg-foreground has-checked:font-medium has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-foreground"
                                        >
                                            <input
                                                type="radio"
                                                name="rating"
                                                value={rating}
                                                required
                                                className="sr-only"
                                            />
                                            {rating}
                                            <span className="sr-only">
                                                {rating === 1 && ', tidak suka'}
                                                {rating === 5 &&
                                                    ', suka sekali'}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                <div
                                    aria-hidden="true"
                                    className="mt-1.5 flex justify-between text-[0.9375rem] text-muted-foreground"
                                >
                                    <span>Tidak suka</span>
                                    <span>Suka sekali</span>
                                </div>
                                {errors.rating && (
                                    <p
                                        id="nilai-salah"
                                        role="alert"
                                        className="mt-1 text-destructive"
                                    >
                                        {errors.rating}
                                    </p>
                                )}
                            </fieldset>
                            <Field
                                id="cerita"
                                label="Ceritakan wanginya"
                                error={errors.body}
                                className="mt-6"
                            >
                                {(control) => (
                                    <textarea
                                        {...control}
                                        name="body"
                                        required
                                        minLength={10}
                                        maxLength={2000}
                                        placeholder="Tercium seperti apa, tahan berapa lama, dipakai ke mana?"
                                        className={`${controlClass} min-h-37.5 px-3.5 py-3`}
                                    />
                                )}
                            </Field>
                            <p className="mt-3 text-muted-foreground">
                                Ulasan tampil setelah kami periksa, dengan nama{' '}
                                {name}. Yang ditolak hanya spam dan kata kasar.
                                Ulasan yang kurang bagus tetap kami tampilkan.
                            </p>
                            <div className="mt-6 flex items-center justify-end gap-6">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className={button()}
                                >
                                    Kirim ulasan
                                </button>
                                <Link
                                    href={show(order.number)}
                                    className={textLink}
                                >
                                    Nanti saja
                                </Link>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </div>
    );
}
