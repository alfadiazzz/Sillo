import { Form, Head, Link } from '@inertiajs/react';
import Field from '@/components/field';
import PasswordInput from '@/components/password-input';
import { button, inlineLink, Notice, textLink } from '@/components/shop/ui';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import { show as track } from '@/routes/track';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    return (
        <>
            <Head title="Masuk" />
            {status && <Notice role="status" title={status} className="mb-6" />}
            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="space-y-4.5"
            >
                {({ processing, errors }) => (
                    <>
                        <Field id="email" label="Email" error={errors.email}>
                            {(control) => (
                                <Input
                                    {...control}
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    autoComplete="email"
                                    placeholder="nama@email.com"
                                    className="h-12"
                                />
                            )}
                        </Field>
                        <Field
                            id="password"
                            label="Kata sandi"
                            error={errors.password}
                        >
                            {(control) => (
                                <PasswordInput
                                    {...control}
                                    name="password"
                                    required
                                    autoComplete="current-password"
                                    placeholder="Kata sandimu"
                                />
                            )}
                        </Field>
                        <div className="flex items-center justify-between gap-4">
                            <label className="flex min-h-11 cursor-pointer items-center gap-3">
                                <Checkbox name="remember" />
                                Ingat aku
                            </label>
                            {canResetPassword && (
                                <Link href={request()} className={textLink}>
                                    Lupa kata sandi?
                                </Link>
                            )}
                        </div>
                        <button
                            type="submit"
                            disabled={processing}
                            className={button('dark', 'w-full')}
                        >
                            Masuk
                        </button>
                    </>
                )}
            </Form>
            <p className="mt-6 text-muted-foreground">
                Belum punya akun?{' '}
                <Link href={register()} className={inlineLink}>
                    Daftar
                </Link>
            </p>
            <p className="mt-4 text-muted-foreground">
                Memesan tanpa akun?{' '}
                <Link href={track()} className={inlineLink}>
                    Lacak pesanan
                </Link>
            </p>
        </>
    );
}

Login.layout = {
    title: 'Masuk',
    description: 'Untuk melihat pesanan, wishlist, dan alamat tersimpan.',
};
