import { CanvasTexture, SRGBColorSpace } from 'three';
import logo from '../../../../docs/brand/svg/sillo-logo-untuk-latar-terang.svg';

const WIDTH = 512;
const HEIGHT = 714;

async function loadImage(src: string): Promise<HTMLImageElement> {
    const image = new Image();
    image.src = src;
    await image.decode();

    return image;
}

/** Label kertas botol. Baris nama parfum dan merek ditambahkan di langkah pilih wangi. */
export async function createLabelTexture(): Promise<CanvasTexture> {
    const [image] = await Promise.all([
        loadImage(logo),
        document.fonts.load('400 34px "Hanken Grotesk"'),
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d')!;

    context.fillStyle = '#ede6d6';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.drawImage(image, 46, 150, 420, (420 * 91) / 243);
    context.fillStyle = '#14201c';
    context.fillRect(76, 520, 360, 2);
    context.font = '400 34px "Hanken Grotesk", sans-serif';
    context.textAlign = 'center';
    context.fillText('Di-decant oleh Sillo', WIDTH / 2, 586);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.flipY = false;
    texture.anisotropy = 8;

    return texture;
}
