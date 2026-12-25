import { Head, usePage } from '@inertiajs/react';

/** Judul, deskripsi, alamat resmi, dan data untuk mesin pencari di halaman umum. */
export default function Seo({
    title,
    description,
    image,
    schema,
}: {
    title: string;
    description: string;
    image?: string;
    schema?: Record<string, unknown>;
}) {
    const { url, props } = usePage();
    // Hasil filter tetap satu halaman yang sama bagi mesin pencari.
    const address = props.siteUrl.replace(/\/$/, '') + url.split(/[?#]/)[0];

    return (
        <Head title={title}>
            <meta
                head-key="description"
                name="description"
                content={description}
            />
            <link head-key="canonical" rel="canonical" href={address} />
            <meta head-key="og:type" property="og:type" content="website" />
            <meta
                head-key="og:site_name"
                property="og:site_name"
                content="Sillo"
            />
            <meta head-key="og:title" property="og:title" content={title} />
            <meta
                head-key="og:description"
                property="og:description"
                content={description}
            />
            <meta head-key="og:url" property="og:url" content={address} />
            {image && (
                <meta head-key="og:image" property="og:image" content={image} />
            )}
            {schema && (
                <script
                    head-key="schema"
                    type="application/ld+json"
                    // Tanda < diganti supaya isi data tidak bisa menutup tag script.
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(schema).replaceAll(
                            '<',
                            '\\u003c',
                        ),
                    }}
                />
            )}
        </Head>
    );
}
