/** Kegagalan dengan pesan dari server yang boleh ditampilkan ke pembeli. */
export class RequestFailed extends Error {}

/** Kirim JSON dan baca jawabannya, dengan token CSRF dari cookie Laravel. */
export async function postJson<T>(url: string, body: object = {}): Promise<T> {
    const token = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1];
    let response: Response;

    try {
        response = await fetch(url, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': decodeURIComponent(token ?? ''),
            },
            body: JSON.stringify(body),
        });
    } catch {
        throw new RequestFailed('Koneksimu terputus. Coba lagi.');
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new RequestFailed(
            // 419 dan 5xx membawa pesan berbahasa Inggris dari Laravel.
            [409, 422, 503].includes(response.status) && data.message
                ? data.message
                : 'Permintaannya gagal. Muat ulang halaman ini lalu coba lagi.',
        );
    }

    return data as T;
}
