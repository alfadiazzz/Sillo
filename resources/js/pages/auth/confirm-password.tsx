import { Form, Head } from '@inertiajs/react';
import Field from '@/components/field';
import PasswordInput from '@/components/password-input';
import { button } from '@/components/shop/ui';
import { store } from '@/routes/password/confirm';

export default function ConfirmPassword() {
    return (
        <>
            <Head title="Konfirmasi kata sandi" />
            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="space-y-4.5"
            >
                {({ processing, errors }) => (
                    <>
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
                                    autoFocus
                                    autoComplete="current-password"
                                />
                            )}
                        </Field>
                        <button
                            type="submit"
                            disabled={processing}
                            className={button('dark', 'w-full')}
                        >
                            Lanjut
                        </button>
                    </>
                )}
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: 'Konfirmasi',
    description:
        'Halaman berikutnya berisi pengaturan penting. Tulis kata sandimu untuk melanjutkan.',
};
