import { useState } from 'react';

export type BrandVideoData = {
    url: string;
    provider: string;
    embed: string | null;
    portrait: boolean;
};

/** Pemutar baru dimuat setelah ditekan, jadi TikTok atau YouTube tidak melacak sebelum itu. */
export default function BrandVideo({
    brand,
    video,
}: {
    brand: string;
    video: BrandVideoData;
}) {
    const [playing, setPlaying] = useState(false);
    const { provider, embed, portrait, url } = video;

    return (
        <div
            className={`grid gap-8 lg:items-center lg:gap-28 ${portrait ? 'lg:grid-cols-[1fr_21rem]' : 'lg:grid-cols-[5fr_7fr]'}`}
        >
            <div>
                <h2 className="text-[2.125rem] leading-[1.12] md:text-[3.5rem]">
                    Video dari {brand}
                </h2>
                <p className="mt-4 max-w-md md:text-lg">
                    Video resmi mereknya di {provider}.
                    {embed &&
                        ` Baru dimuat setelah kamu menekan putar, jadi ${provider} tidak melacakmu sebelum itu.`}
                </p>
                <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4 hover:decoration-2"
                >
                    Buka di {provider}
                    <span className="sr-only"> (tab baru)</span>
                </a>
            </div>
            {embed && (
                <div
                    className={`w-full overflow-hidden rounded-md bg-foreground text-[#ede6d6] ${portrait ? 'mx-auto aspect-[9/16] max-w-84' : 'aspect-video'}`}
                >
                    {playing ? (
                        <iframe
                            src={`${embed}?autoplay=1&rel=0`}
                            title={`Video dari ${brand} di ${provider}`}
                            allow="autoplay; encrypted-media; fullscreen"
                            referrerPolicy="strict-origin-when-cross-origin"
                            className="size-full border-0"
                        />
                    ) : (
                        <button
                            type="button"
                            onClick={() => setPlaying(true)}
                            className="flex size-full cursor-pointer flex-col items-center justify-center gap-4 font-medium outline-offset-[-8px] hover:bg-[#1f2925]"
                        >
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 56 56"
                                className="w-14"
                            >
                                <circle
                                    cx="28"
                                    cy="28"
                                    r="27"
                                    className="fill-none stroke-current"
                                    strokeWidth="1.5"
                                />
                                <path
                                    d="M23 18 39 28 23 38Z"
                                    className="fill-current"
                                />
                            </svg>
                            Putar video
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
