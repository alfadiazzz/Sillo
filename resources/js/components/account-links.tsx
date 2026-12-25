import { Link, usePage } from '@inertiajs/react';
import { dashboard, login, logout } from '@/routes';
import { index as admin } from '@/routes/admin';

const linkClass =
    'flex min-h-11 items-center hover:underline underline-offset-4';

export default function AccountLinks() {
    const { auth } = usePage().props;

    if (!auth.user) {
        return (
            <Link href={login()} className={linkClass}>
                Masuk
            </Link>
        );
    }

    const isAdmin = auth.user.role === 'admin';

    return (
        <>
            <Link href={isAdmin ? admin() : dashboard()} className={linkClass}>
                {isAdmin ? 'Admin' : 'Akun'}
            </Link>
            <Link
                href={logout()}
                as="button"
                className={`cursor-pointer ${linkClass}`}
            >
                Keluar
            </Link>
        </>
    );
}
