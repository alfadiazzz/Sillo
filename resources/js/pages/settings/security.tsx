import { Head } from '@inertiajs/react';
import ManageTwoFactor from '@/components/manage-two-factor';
import type { Props } from '@/components/manage-two-factor';
import { pageTitle } from '@/components/shop/ui';

export default function Security(props: Props) {
    return (
        <>
            <Head title="Verifikasi dua langkah" />
            <h1 className={pageTitle}>Verifikasi dua langkah</h1>
            <div className="mt-6 max-w-130 md:mt-9">
                <ManageTwoFactor {...props} />
            </div>
        </>
    );
}
