import { Form, Head } from '@inertiajs/react';
import Field from '@/components/field';
import PasswordInput from '@/components/password-input';
import { button } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { passwordHint } from '@/lib/password';
import { update } from '@/routes/password';

export default function ResetPassword({
    token,
    email,
    passwordRules,
}: {
    token: string;
    email: string;
    passwordRules: string;
}) {
    return (
        <>
            <Head title="Kata sandi baru" />
            <Form
                {...update.form()}
                transform={(data) => ({
                    ...data,
                    token,
                    email,
                    password_confirmation: data.password,
                })}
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
                                    value={email}
                                    readOnly
                                    autoComplete="email"
                                    className="h-12"
                                />
                            )}
                        </Field>
                        <Field
                            id="password"
                            label="Kata sandi baru"
                            hint={passwordHint(passwordRules)}
                            error={errors.password}
                        >
                            {(control) => (
                                <PasswordInput
                                    {...control}
                                    name="password"
                                    required
                                    autoFocus
                                    autoComplete="new-password"
                                    passwordrules={passwordRules}
                                />
                            )}
                        </Field>
                        <button
                            type="submit"
                            disabled={processing}
                            className={button('dark', 'w-full')}
                        >
                            Simpan kata sandi
                        </button>
                    </>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'Kata sandi baru',
    description: 'Setelah disimpan, masuk lagi dengan kata sandi ini.',
};
