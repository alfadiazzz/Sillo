import logoDark from '../../../docs/brand/svg/sillo-logo-untuk-latar-gelap.svg';
import logoLight from '../../../docs/brand/svg/sillo-logo-untuk-latar-terang.svg';

/** Memakai berkas logo asli dari docs/brand, tanpa digambar ulang. */
export default function Logo({
    on = 'light',
    className = 'w-24',
}: {
    on?: 'light' | 'dark';
    className?: string;
}) {
    return (
        <img
            src={on === 'dark' ? logoDark : logoLight}
            alt="Sillo"
            width={243}
            height={91}
            className={`h-auto ${className}`}
        />
    );
}
