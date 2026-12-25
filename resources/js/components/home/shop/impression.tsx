import { Link } from '@inertiajs/react';
import ImpressionSource from '@/components/impression-source';
import VolumeGauge from '@/components/volume-gauge';
import { perfume as perfumePage } from '@/routes';
import Panel from './panel';
import type { Spotlight } from '../types';

export default function Impression({ perfume }: { perfume: Spotlight }) {
    return (
        <Panel>
            <div className="mx-auto grid w-full max-w-7xl gap-14 px-5 py-20 md:grid-cols-[1fr_auto] md:items-center md:gap-20 md:px-12 md:py-36 lg:gap-32">
                <div>
                    <h2 className="text-lg font-medium">
                        Kesan pemilik parfum
                    </h2>
                    {perfume.impression ? (
                        <blockquote className="mt-6 max-w-3xl font-display text-3xl leading-snug font-light text-pretty md:text-5xl md:leading-[1.2]">
                            {perfume.impression}
                        </blockquote>
                    ) : (
                        <p className="mt-6 max-w-2xl font-display text-3xl leading-snug font-light md:text-5xl">
                            Kesan untuk parfum ini belum ditulis.
                        </p>
                    )}
                    {perfume.impression && (
                        <ImpressionSource className="mt-6" />
                    )}
                    <p className="mt-8 text-lg">
                        <Link
                            href={perfumePage(perfume.slug)}
                            className="font-medium underline underline-offset-4 hover:decoration-2"
                        >
                            {perfume.name}
                        </Link>
                        , {perfume.brand}
                    </p>
                </div>
                <div className="flex items-center gap-8 border-t border-border pt-12 md:border-0 md:pt-0">
                    <VolumeGauge
                        remaining={perfume.remaining}
                        initial={perfume.initial}
                        className="flex items-end gap-6 md:flex-col md:items-start *:[svg]:h-56 *:md:[svg]:h-80"
                    />
                </div>
            </div>
        </Panel>
    );
}
