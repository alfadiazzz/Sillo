import { Head } from '@inertiajs/react';
import Opening from '@/components/home/opening';
import Closing from '@/components/home/shop/closing';
import Entrances from '@/components/home/shop/entrances';
import Picks from '@/components/home/shop/picks';
import Questions from '@/components/home/shop/questions';
import SamplePack from '@/components/home/shop/sample-pack';
import Impression from '@/components/home/shop/impression';
import type {
    Pick,
    Scent,
    SizeOption,
    Spotlight,
} from '@/components/home/types';

export default function Welcome({
    sizes,
    scents,
    picks,
    spotlight,
}: {
    sizes: SizeOption[];
    scents: Scent[];
    picks: Pick[];
    spotlight: Spotlight | null;
}) {
    return (
        <>
            <Head title="Decant parfum 2, 5, dan 10 ml">
                <meta
                    name="description"
                    content="Decant parfum 2, 5, dan 10 ml, dituang dari botol asli koleksi pribadi."
                />
            </Head>
            <Opening sizes={sizes} scents={scents} />
            <Entrances />
            <Picks picks={picks} />
            {spotlight && <Impression perfume={spotlight} />}
            <SamplePack />
            <Questions />
            <Closing />
        </>
    );
}
