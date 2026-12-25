import Logo from '@/components/logo';

export default function ShopFooter({
    container = 'mx-auto w-full max-w-7xl px-5 md:px-12',
}: {
    container?: string;
}) {
    return (
        <footer className="bg-foreground text-[#ede6d6]">
            <div
                className={`${container} grid gap-6 py-12 md:grid-cols-2 md:items-end`}
            >
                <div className="space-y-4">
                    <Logo on="dark" className="w-28" />
                    <p>Decant parfum 2, 5, dan 10 ml dari koleksi pribadi.</p>
                </div>
                <p className="max-w-md text-sm text-[#c9c6b9] md:justify-self-end">
                    Sillo menuang ulang parfum dari botol milik sendiri dan
                    tidak berafiliasi dengan merek yang dijual.
                </p>
            </div>
        </footer>
    );
}
