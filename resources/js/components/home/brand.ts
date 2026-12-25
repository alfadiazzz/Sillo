import icon from '../../../../docs/brand/svg/sillo-ikon-latar-hijau.svg?raw';
import logo from '../../../../docs/brand/svg/sillo-logo-untuk-latar-gelap.svg?raw';
import closingWord from './kata-sillo.svg?raw';

const toUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Kata Sillo raksasa di pembuka: bentuk dari berkas logo, garisnya ditebalkan dan tepi kosongnya dipotong. */
export const bigWord = logo
    .replace('stroke-width="2.2"', 'stroke-width="5"')
    .replace('viewBox="40 58 243 91"', 'viewBox="54 72.5 215 62"');

/** Kata Sillo raksasa di penutup: S, I, dan O dari font Inter Display Bold, dua "l" tetap tabung. */
export const closingWordUrl = toUrl(closingWord);

/** Logo dua botol dari berkas ikon, tanpa kotak hijau dan tepi kosongnya. */
export const iconUrl = toUrl(
    icon
        .replace('<rect width="512" height="512" fill="#14201C"/>', '')
        .replace('viewBox="0 0 512 512"', 'viewBox="140 106 232 300"'),
);
