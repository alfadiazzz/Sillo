import { Form, Head, Link, setLayoutProps, usePage } from '@inertiajs/react';
import { button, Notice, textLink } from '@/components/shop/ui';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    const { auth } = usePage().props;

    setLayoutProps({
        title: 'Cek emailmu',
        description: `Kami mengirim tautan ke ${auth.user.email}. Buka tautan itu supaya pesanan lamamu ikut masuk ke akun ini.`,
    });

    return (
        <>
            <Head title="Cek emailmu" />
            {status === 'verification-link-sent' && (
                <Notice
                    role="status"
                    title="Tautan baru sudah dikirim"
                    className="mb-6"
                />
            )}
            <Form {...send.form()}>
                {({ processing }) => (
                    <button
                        type="submit"
                        disabled={processing}
                        className={button('line', 'w-full')}
                    >
                        Kirim ulang
                    </button>
                )}
            </Form>
            <p className="mt-4.5 text-muted-foreground">
                Tidak ada? Cek folder spam dulu.
            </p>
            <div className="mt-2 flex gap-6">
                <Link href={edit()} className={textLink}>
                    Ganti alamat email
                </Link>
                <Link href={logout()} as="button" className={textLink}>
                    Keluar
                </Link>
            </div>
        </>
    );
}
