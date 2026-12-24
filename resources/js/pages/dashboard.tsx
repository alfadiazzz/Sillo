import { Head, Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { edit } from '@/routes/profile';

export default function Dashboard() {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Akun" />
            <div className="space-y-6">
                <h1 className="text-4xl">Halo, {auth.user.name}</h1>
                <p>Kamu belum punya pesanan.</p>
                <Button asChild variant="outline">
                    <Link href={edit()}>Pengaturan akun</Link>
                </Button>
            </div>
        </>
    );
}
