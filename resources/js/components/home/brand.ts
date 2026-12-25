import icon from '../../../../docs/brand/svg/sillo-ikon-latar-hijau.svg?raw';
import bigWord from './kata-sillo.svg?raw';

const toUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Kata Sillo raksasa: S, I, dan O dari font Inter Display Bold, dua "l" tetap tabung seperti di logo. */
export { bigWord };

export const bigWordUrl = toUrl(bigWord);

/** Logo dua botol dari berkas ikon, tanpa kotak hijau dan tepi kosongnya. */
export const iconUrl = toUrl(
    icon
        .replace('<rect width="512" height="512" fill="#14201C"/>', '')
        .replace('viewBox="0 0 512 512"', 'viewBox="140 106 232 300"'),
);
