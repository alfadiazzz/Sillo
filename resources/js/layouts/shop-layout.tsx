import type { PropsWithChildren } from 'react';
import StoreLayout, { SHOP_CONTAINER } from './store-layout';

/** Halaman akun: kerangka toko dengan isi yang diberi jarak tepi. */
export default function ShopLayout({ children }: PropsWithChildren) {
    return (
        <StoreLayout>
            <div className={`${SHOP_CONTAINER} pt-6 pb-20`}>{children}</div>
        </StoreLayout>
    );
}
