import { CanvasTexture, SRGBColorSpace } from 'three';
import logo from '../../../../docs/brand/svg/sillo-logo-untuk-latar-terang.svg';

const WIDTH = 512;
const HEIGHT = 714;
const MARGIN = 46;
const BODY = '"Hanken Grotesk", sans-serif';
const DISPLAY = 'Jost, sans-serif';

export type LabelText = { name: string; brand: string };

async function loadImage(src: string): Promise<HTMLImageElement> {
    const image = new Image();
    // Server Vite memakai port lain, dan gambar tanpa ini tidak bisa jadi tekstur.
    image.crossOrigin = 'anonymous';
    image.src = src;
    await image.decode();

    return image;
}

/** Mengecilkan huruf sampai muat. Nama yang tetap kepanjangan dipecah dua baris. */
function fitName(context: CanvasRenderingContext2D, name: string): string[] {
    const width = WIDTH - MARGIN * 2;
    const words = name.split(' ');
    const middle = Math.ceil(words.length / 2);
    const options = [
        [name],
        [words.slice(0, middle).join(' '), words.slice(middle).join(' ')],
    ];

    for (const lines of options) {
        for (let size = 60; size >= 44; size -= 4) {
            context.font = `400 ${size}px ${DISPLAY}`;

            if (
                lines.every((line) => context.measureText(line).width <= width)
            ) {
                return lines;
            }
        }
    }

    context.font = `400 36px ${DISPLAY}`;

    return options[1];
}

/** Label kertas botol: logo, nama dan merek jika ada, lalu keterangan decant. */
export async function createLabelTexture(
    text?: LabelText,
): Promise<CanvasTexture> {
    const [image] = await Promise.all([
        loadImage(logo),
        document.fonts.load('400 34px "Hanken Grotesk"'),
        document.fonts.load('400 60px Jost'),
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d')!;
    const center = WIDTH / 2;

    context.fillStyle = '#ede6d6';
    context.fillRect(0, 0, WIDTH, HEIGHT);

    const logoWidth = text ? 260 : 420;
    context.drawImage(
        image,
        center - logoWidth / 2,
        text ? 84 : 150,
        logoWidth,
        (logoWidth * 91) / 243,
    );

    context.fillStyle = '#14201c';
    context.textAlign = 'center';

    if (text) {
        const lines = fitName(context, text.name);
        lines.forEach((line, index) =>
            context.fillText(
                line,
                center,
                350 + (index - (lines.length - 1) / 2) * 62,
            ),
        );
        context.font = `400 34px ${BODY}`;
        context.fillText(text.brand, center, 450, WIDTH - MARGIN * 2);
    }

    context.fillRect(76, 540, 360, 2);
    context.font = `400 34px ${BODY}`;
    context.fillText('Di-decant oleh Sillo', center, 604);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.flipY = false;
    texture.anisotropy = 8;

    return texture;
}
