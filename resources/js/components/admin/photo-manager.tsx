import { router, useForm, usePoll } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import Field from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { destroy } from '@/routes/admin/images';
import type { Photo } from '@/types';

export default function PhotoManager({
    title,
    description,
    photos,
    uploadUrl,
}: {
    title: string;
    description: string;
    photos: Photo[];
    uploadUrl: string;
}) {
    const input = useRef<HTMLInputElement>(null);
    const form = useForm<{ image: File | null }>({ image: null });
    const waiting = photos.some((photo) => photo.status === 'menunggu');
    const { start, stop } = usePoll(
        3000,
        { only: ['images'] },
        { autoStart: false },
    );

    useEffect(() => {
        if (waiting) {
            start();
        } else {
            stop();
        }

        return stop;
    }, [waiting, start, stop]);

    const upload = () => {
        form.post(uploadUrl, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();

                if (input.current) {
                    input.current.value = '';
                }
            },
        });
    };

    return (
        <section className="space-y-5">
            <div>
                <h2 className="text-2xl">{title}</h2>
                <p className="text-muted-foreground">{description}</p>
            </div>

            {photos.length === 0 ? (
                <p>Belum ada foto.</p>
            ) : (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {photos.map((photo) => (
                        <li key={photo.id} className="space-y-2">
                            <PhotoPreview photo={photo} />
                            <Button
                                variant="outline"
                                size="sm"
                                aria-label={`Hapus ${photo.alt}`}
                                onClick={() =>
                                    router.delete(destroy(photo.id), {
                                        preserveScroll: true,
                                    })
                                }
                            >
                                Hapus
                            </Button>
                        </li>
                    ))}
                </ul>
            )}

            <form
                className="flex flex-col gap-4 sm:flex-row sm:items-start"
                onSubmit={(event) => {
                    event.preventDefault();
                    upload();
                }}
            >
                <Field
                    id="image"
                    label="Tambah foto"
                    hint="JPG, PNG, atau WebP, paling besar 12 MB. Sisi terpendek minimal 400 piksel."
                    error={form.errors.image}
                    className="flex-1"
                >
                    {(props) => (
                        <Input
                            {...props}
                            ref={input}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(event) =>
                                form.setData(
                                    'image',
                                    event.target.files?.[0] ?? null,
                                )
                            }
                        />
                    )}
                </Field>
                <Button
                    type="submit"
                    variant="outline"
                    className="sm:mt-6"
                    disabled={!form.data.image || form.processing}
                >
                    {form.processing ? 'Mengunggah' : 'Unggah'}
                </Button>
            </form>
        </section>
    );
}

function PhotoPreview({ photo }: { photo: Photo }) {
    if (photo.status !== 'siap') {
        return (
            <div className="flex aspect-square items-center justify-center bg-muted p-4 text-center text-sm">
                {photo.status === 'gagal'
                    ? 'Foto ini tidak bisa diproses. Hapus, lalu unggah foto lain.'
                    : 'Sedang diproses'}
            </div>
        );
    }

    return (
        <img
            src={photo.sources[0]?.url}
            srcSet={photo.sources
                .map((source) => `${source.url} ${source.width}w`)
                .join(', ')}
            sizes="(min-width: 640px) 300px, 45vw"
            width={photo.width ?? undefined}
            height={photo.height ?? undefined}
            alt={photo.alt}
            loading="lazy"
            className="aspect-square w-full bg-muted object-cover"
        />
    );
}
