import { Form, Head, Link, usePage } from '@inertiajs/react';
import DeleteUser from '@/components/delete-user';
import Field from '@/components/field';
import PasswordInput from '@/components/password-input';
import {
    button,
    Notice,
    pageTitle,
    sectionTitle,
    textLink,
} from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { passwordHint } from '@/lib/password';
import { update } from '@/routes/profile';
import { edit as security } from '@/routes/security';
import { update as updatePassword } from '@/routes/user-password';
import { send } from '@/routes/verification';

export default function Profile({
    status,
    passwordRules,
}: {
    status?: string;
    passwordRules: string;
}) {
    const { user } = usePage().props.auth;
    const verified = user.email_verified_at !== null;

    return (
        <>
            <Head title="Data akun" />
            <h1 className={pageTitle}>Data akun</h1>
            <div className="mt-6 max-w-130 md:mt-9">
                {!verified && (
                    <Notice
                        title="Emailmu belum terverifikasi"
                        className="mb-6"
                    >
                        <p>
                            {status === 'verification-link-sent'
                                ? 'Tautan baru sudah dikirim. Buka emailmu untuk melanjutkan.'
                                : 'Buka tautan yang kami kirim ke emailmu supaya pesanan dan wishlist bisa dibuka.'}
                        </p>
                        <Link href={send()} as="button" className={textLink}>
                            Kirim ulang
                        </Link>
                    </Notice>
                )}
                <Form
                    {...update.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-4.5"
                >
                    {({ processing, errors }) => (
                        <>
                            <Field id="name" label="Nama" error={errors.name}>
                                {(control) => (
                                    <Input
                                        {...control}
                                        name="name"
                                        defaultValue={user.name}
                                        required
                                        maxLength={255}
                                        autoComplete="name"
                                        className="h-12"
                                    />
                                )}
                            </Field>
                            <Field
                                id="email"
                                label="Email"
                                hint="Email baru perlu diverifikasi lagi."
                                error={errors.email}
                            >
                                {(control) => (
                                    <Input
                                        {...control}
                                        type="email"
                                        name="email"
                                        defaultValue={user.email}
                                        required
                                        autoComplete="email"
                                        className="h-12"
                                    />
                                )}
                            </Field>
                            <button
                                type="submit"
                                disabled={processing}
                                className={button()}
                            >
                                Simpan
                            </button>
                        </>
                    )}
                </Form>
                {verified && (
                    <>
                        <h2 className={`mt-12 ${sectionTitle}`}>
                            Ganti kata sandi
                        </h2>
                        <Form
                            {...updatePassword.form()}
                            options={{ preserveScroll: true }}
                            transform={(data) => ({
                                ...data,
                                password_confirmation: data.password,
                            })}
                            resetOnSuccess
                            resetOnError
                            className="mt-4.5 space-y-4.5"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <Field
                                        id="current_password"
                                        label="Kata sandi sekarang"
                                        error={errors.current_password}
                                    >
                                        {(control) => (
                                            <PasswordInput
                                                {...control}
                                                name="current_password"
                                                required
                                                autoComplete="current-password"
                                            />
                                        )}
                                    </Field>
                                    <Field
                                        id="new_password"
                                        label="Kata sandi baru"
                                        hint={passwordHint(passwordRules)}
                                        error={errors.password}
                                    >
                                        {(control) => (
                                            <PasswordInput
                                                {...control}
                                                name="password"
                                                required
                                                autoComplete="new-password"
                                                passwordrules={passwordRules}
                                            />
                                        )}
                                    </Field>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className={button('line')}
                                    >
                                        Ganti kata sandi
                                    </button>
                                </>
                            )}
                        </Form>
                        <h2 className={`mt-12 ${sectionTitle}`}>
                            Verifikasi dua langkah
                        </h2>
                        <p className="mt-2.5">
                            Kode dari aplikasi di HP-mu diminta setiap kali
                            masuk.
                        </p>
                        <Link href={security()} className={textLink}>
                            Atur
                        </Link>
                        {user.role !== 'admin' && <DeleteUser />}
                    </>
                )}
            </div>
        </>
    );
}
