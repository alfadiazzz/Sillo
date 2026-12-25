/** Kesan di toko adalah rangkuman, jadi asalnya selalu disebut di dekatnya. */
export default function ImpressionSource({
    className = '',
}: {
    className?: string;
}) {
    return (
        <p className={`text-muted-foreground ${className}`}>
            Dirangkum Sillo dari ulasan pembeli di Shopee dan Tokopedia, bukan
            ulasan pelanggan Sillo.
        </p>
    );
}
