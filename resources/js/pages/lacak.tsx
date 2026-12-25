import { Form, Head, Link, usePage } from '@inertiajs/react';
import Field from '@/components/field';
import { button, Notice, pageTitle, textLink } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { dashboard } from '@/routes';
import { store } from '@/routes/track';

export default function TrackPage() {
    const { auth } = usePage().props;

    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-18 md:pt-10 md:pb-35`}>
            <Head title="Lacak pesanan" />
            <div className="max-w-lg">
                <h1 className={pageTitle}>Lacak pesanan</h1>
                <p className="mt-4 mb-7 md:text-lg">
                    Nomor pesanan ada di email yang kami kirim setelah kamu
                    memesan.
                </p>
                <Form {...store.form()} className="space-y-4.5">
                    {({ errors, processing }) => (
                        <>
                            {errors.order && (
                                <Notice
                                    error
                                    role="alert"
                                    title="Pesanan tidak ditemukan"
                                >
                                    <p>{errors.order}</p>
                                </Notice>
                            )}
                            <Field
                                id="number"
                                label="Nomor pesanan"
                                error={errors.number}
                            >
                                {(props) => (
                                    <Input
                                        {...props}
                                        name="number"
                                        required
                                        autoComplete="off"
                                        placeholder="SLO-XXXX-XXXX"
                                        className="h-12 uppercase"
                                    />
                                )}
                            </Field>
                            <Field
                                id="email"
                                label="Email yang dipakai memesan"
                                error={errors.email}
                            >
                                {(props) => (
                                    <Input
                                        {...props}
                                        type="email"
                                        name="email"
                                        required
                                        autoComplete="email"
                                        placeholder="nama@email.com"
                                        className="h-12"
                                    />
                                )}
                            </Field>
                            <button
                                type="submit"
                                disabled={processing}
                                className={button('dark', 'w-full')}
                            >
                                Cari pesanan
                            </button>
                        </>
                    )}
                </Form>
                <p className="mt-4 text-muted-foreground">
                    {auth.user ? 'Pesanan dari akunmu: ' : 'Punya akun? '}
                    <Link
                        href={dashboard()}
                        className={`${textLink} text-foreground`}
                    >
                        Lihat riwayat pesanan
                    </Link>
                </p>
            </div>
        </div>
    );
}
