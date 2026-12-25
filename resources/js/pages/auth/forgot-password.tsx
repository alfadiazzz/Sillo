import { Form, Head, Link } from '@inertiajs/react';
import Field from '@/components/field';
import { button, Notice, textLink } from '@/components/shop/ui';
import { Input } from '@/components/ui/input';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <>
            <Head title="Lupa kata sandi" />
            {status && <Notice role="status" title={status} className="mb-6" />}
            <Form {...email.form()} className="space-y-4.5">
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
                        <button
                            type="submit"
                            disabled={processing}
                            className={button('dark', 'w-full')}
                        >
                            Kirim tautan
                        </button>
                    </>
                )}
            </Form>
            <Link href={login()} className={`mt-3 ${textLink}`}>
                Kembali ke halaman masuk
            </Link>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Lupa kata sandi',
    description:
        'Tulis emailmu. Kami kirim tautan untuk membuat kata sandi baru.',
};
