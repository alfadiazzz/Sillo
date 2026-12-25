import { Link, usePage } from '@inertiajs/react';
import { dashboard, login } from '@/routes';
import { index as admin } from '@/routes/admin';
import { show as cart } from '@/routes/cart';

const linkClass =
    'flex min-h-11 items-center whitespace-nowrap hover:underline underline-offset-4';

/** Keranjang dan akun. Tombol keluar ada di halaman akun dan di menu admin. */
export default function AccountLinks() {
    const { auth, cartCount, showcase } = usePage().props;
    const [href, label] = !auth.user
        ? [login(), 'Masuk']
        : auth.user.role === 'admin'
          ? [admin(), 'Admin']
          : [dashboard(), 'Akun'];

    return (
        <>
            <Link href={cart()} className={linkClass}>
                Keranjang{cartCount > 0 && ` (${cartCount})`}
            </Link>
            {!showcase && (
                <Link href={href} className={linkClass}>
                    {label}
                </Link>
            )}
        </>
    );
}
