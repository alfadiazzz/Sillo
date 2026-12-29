import { Form, Link } from '@inertiajs/react';
import Field from '@/components/field';
import InputError from '@/components/input-error';
import Seo from '@/components/seo';
import { button, inlineLink, Notice, pageTitle } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { SHOP_CONTAINER } from '@/layouts/store-layout';
import { catalog } from '@/routes';
import { privacy } from '@/routes/policy';
import { store } from '@/routes/waitlist';

export default function WaitlistPage() {
    return (
        <div className={`${SHOP_CONTAINER} pt-5 pb-18 md:pt-10 md:pb-35`}>
            <Seo
                title="Kabari aku saat Sillo buka"
                description="Tinggalkan email untuk dikabari sekali saat Sillo dibuka."
            />
            <div className="max-w-lg">
                <h1 className={pageTitle}>Kabari aku saat Sillo buka</h1>
                <Form {...store.form()} options={{ preserveScroll: true }}>
                    {({ errors, processing, wasSuccessful }) =>
                        wasSuccessful ? (
                            <>
                                <Notice
                                    role="status"
                                    title="Emailmu sudah dicatat."
                                    className="mt-7"
                                >
                                    <p>Kami kabari sekali saat Sillo dibuka.</p>
                                </Notice>
                                <Link
                                    href={catalog()}
                                    className={button('dark', 'mt-6 w-fit')}
                                >
                                    Lihat koleksi
                                </Link>
                            </>
                        ) : (
                            <div className="mt-4 space-y-5">
                                <p className="md:text-lg">
                                    Tinggalkan emailmu. Kami hanya mengabari
                                    sekali, saat kamu sudah bisa memesan.
                                </p>
                                <Field
                                    id="email"
                                    label="Email"
                                    error={errors.email}
                                >
                                    {(props) => (
                                        <Input
                                            {...props}
                                            type="email"
                                            name="email"
                                            required
                                            maxLength={255}
                                            autoComplete="email"
                                            placeholder="nama@email.com"
                                            className="h-12"
                                        />
                                    )}
                                </Field>
                                <div>
                                    <div className="flex items-start gap-3">
                                        <input
                                            id="consent"
                                            type="checkbox"
                                            name="consent"
                                            value="1"
                                            required
                                            aria-invalid={
                                                errors.consent
                                                    ? true
                                                    : undefined
                                            }
                                            aria-describedby={
                                                errors.consent
                                                    ? 'consent-salah'
                                                    : undefined
                                            }
                                            className="mt-0.5 size-5 shrink-0 cursor-pointer accent-foreground"
                                        />
                                        <label
                                            htmlFor="consent"
                                            className="cursor-pointer"
                                        >
                                            Simpan emailku untuk satu kabar saat
                                            Sillo dibuka.
                                        </label>
                                    </div>
                                    <InputError
                                        id="consent-salah"
                                        message={errors.consent}
                                        className="mt-1 pl-8"
                                    />
                                    <p className="mt-2 pl-8 text-muted-foreground">
                                        Cara kami menyimpannya ada di{' '}
                                        <Link
                                            href={privacy()}
                                            className={inlineLink}
                                        >
                                            halaman Privasi
                                        </Link>
                                        .
                                    </p>
                                </div>
                                {/* Jebakan bot. Orang tidak melihatnya, dan pembaca layar serta tombol Tab melewatinya. */}
                                <div
                                    aria-hidden="true"
                                    className="absolute -left-[9999px]"
                                >
                                    <label htmlFor="catatan">
                                        Jangan diisi
                                    </label>
                                    <input
                                        id="catatan"
                                        name="catatan"
                                        tabIndex={-1}
                                        autoComplete="off"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className={button('dark', 'w-full')}
                                >
                                    Kabari aku
                                </button>
                            </div>
                        )
                    }
                </Form>
            </div>
        </div>
    );
}
