import { Form, Head, Link } from '@inertiajs/react';
import Field from '@/components/field';
import PasswordInput from '@/components/password-input';
import { button, inlineLink } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { passwordHint } from '@/lib/password';
import { login } from '@/routes';
import { store } from '@/routes/register';

export default function Register({ passwordRules }: { passwordRules: string }) {
    return (
        <>
            <Head title="Buat akun" />
            {/* Kata sandinya bisa dilihat, jadi tidak perlu ditulis dua kali. */}
            <Form
                {...store.form()}
                transform={(data) => ({
                    ...data,
                    password_confirmation: data.password,
                })}
                resetOnSuccess={['password']}
                className="space-y-4.5"
            >
                {({ processing, errors }) => (
                    <>
                        <Field id="name" label="Nama" error={errors.name}>
                            {(control) => (
                                <Input
                                    {...control}
                                    name="name"
                                    required
                                    autoFocus
                                    maxLength={255}
                                    autoComplete="name"
                                    placeholder="Namamu"
                                    className="h-12"
                                />
                            )}
                        </Field>
                        <Field id="email" label="Email" error={errors.email}>
                            {(control) => (
                                <Input
                                    {...control}
                                    type="email"
                                    name="email"
                                    required
                                    autoComplete="email"
                                    placeholder="nama@email.com"
                                    className="h-12"
                                />
                            )}
                        </Field>
                        <Field
                            id="password"
                            label="Kata sandi"
                            hint={passwordHint(passwordRules)}
                            error={errors.password}
                        >
                            {(control) => (
                                <PasswordInput
                                    {...control}
                                    name="password"
                                    required
                                    autoComplete="new-password"
                                    placeholder="Kata sandi baru"
                                    passwordrules={passwordRules}
                                />
                            )}
                        </Field>
                        <button
                            type="submit"
                            disabled={processing}
                            className={button('dark', 'w-full')}
                        >
                            Buat akun
                        </button>
                    </>
                )}
            </Form>
            <p className="mt-6 text-muted-foreground">
                Sudah punya akun?{' '}
                <Link href={login()} className={inlineLink}>
                    Masuk
                </Link>
            </p>
        </>
    );
}

Register.layout = {
    title: 'Buat akun',
    description:
        'Kamu tetap bisa memesan tanpa akun. Akun menyimpan alamat dan riwayatmu.',
};
