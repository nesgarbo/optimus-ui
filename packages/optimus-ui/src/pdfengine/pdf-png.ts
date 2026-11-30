/**
 * Reading the pictures the editor places on a page: a PNG decoded to plain samples (no browser needed), and the size and
 * colour layout of a JPEG, which is embedded untouched.
 */
import { applyPredictor, inflate } from './pdf-filters';

/**
 * A decoded picture: 8-bit samples, one or three per pixel, and an optional alpha plane.
 *
 * @group Interface
 */
export interface RasterImage {
    width: number;
    height: number;
    channels: 1 | 3;
    data: Uint8Array;
    alpha: Uint8Array | null;
}

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PASSES = [
    [0, 0, 8, 8],
    [4, 0, 8, 8],
    [0, 4, 4, 8],
    [2, 0, 4, 4],
    [0, 2, 2, 4],
    [1, 0, 2, 2],
    [0, 1, 1, 2]
];

/**
 * Decodes a PNG of any colour type and bit depth, interlaced or not. Samples of 16 bits are cut to 8. Throws when the bytes are not a PNG.
 *
 * @group Method
 */
export function decodePng(bytes: Uint8Array): RasterImage {
    if (bytes.length < 33 || SIGNATURE.some((b, i) => bytes[i] !== b)) throw new Error('Not a PNG');

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let width = 0;
    let height = 0;
    let depth = 8;
    let type = 0;
    let interlace = 0;
    let palette: Uint8Array | null = null;
    let transparency: Uint8Array | null = null;
    const parts: Uint8Array[] = [];

    for (let at = 8; at + 8 <= bytes.length;) {
        const length = view.getUint32(at);
        const name = String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
        const body = bytes.subarray(at + 8, at + 8 + length);

        if (name === 'IHDR') {
            width = view.getUint32(at + 8);
            height = view.getUint32(at + 12);
            depth = bytes[at + 16];
            type = bytes[at + 17];
            interlace = bytes[at + 20];
        } else if (name === 'PLTE') palette = body;
        else if (name === 'tRNS') transparency = body;
        else if (name === 'IDAT') parts.push(body);
        else if (name === 'IEND') break;

        at += 12 + length;
    }

    if (!width || !height || !parts.length) throw new Error('A PNG without data');

    const samples = type === 2 ? 3 : type === 4 ? 2 : type === 6 ? 4 : 1;
    const joined = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let joinedAt = 0;

    for (const part of parts) {
        joined.set(part, joinedAt);
        joinedAt += part.length;
    }

    const raw = inflate(joined);
    const bitsPerPixel = samples * depth;
    const hasAlpha = type === 4 || type === 6 || (transparency !== null && type !== 3) || (type === 3 && transparency !== null);
    const color: 1 | 3 = type === 0 || type === 4 ? 1 : 3;
    const out = new Uint8Array(width * height * color);
    const alpha = hasAlpha ? new Uint8Array(width * height).fill(255) : null;
    const max = (1 << depth) - 1;

    const place = (pass: number[] | null, passWidth: number, passHeight: number, rows: Uint8Array): void => {
        const rowBytes = (passWidth * bitsPerPixel + 7) >> 3;

        for (let y = 0; y < passHeight; y++) {
            for (let x = 0; x < passWidth; x++) {
                const read = (sample: number): number => {
                    if (depth === 8) return rows[y * rowBytes + x * samples + sample];
                    if (depth === 16) return rows[y * rowBytes + (x * samples + sample) * 2];

                    const bit = (x * samples + sample) * depth;

                    return (rows[y * rowBytes + (bit >> 3)] >> (8 - depth - (bit & 7))) & max;
                };
                const read16 = (sample: number): number => (depth === 16 ? (rows[y * rowBytes + (x * samples + sample) * 2] << 8) | rows[y * rowBytes + (x * samples + sample) * 2 + 1] : read(sample));
                const scale = (v: number): number => (depth === 8 || depth === 16 ? v : Math.round((v * 255) / max));
                const dx = pass ? pass[0] + x * pass[2] : x;
                const dy = pass ? pass[1] + y * pass[3] : y;
                const target = dy * width + dx;
                let a = 255;

                if (type === 3) {
                    const index = read(0);

                    out[target * 3] = palette?.[index * 3] ?? 0;
                    out[target * 3 + 1] = palette?.[index * 3 + 1] ?? 0;
                    out[target * 3 + 2] = palette?.[index * 3 + 2] ?? 0;
                    a = transparency && index < transparency.length ? transparency[index] : 255;
                } else if (color === 1) {
                    out[target] = scale(read(0));

                    if (type === 4) a = read(1);
                    else if (transparency && transparency.length >= 2 && read16(0) === ((transparency[0] << 8) | transparency[1])) a = 0;
                } else {
                    out[target * 3] = scale(read(0));
                    out[target * 3 + 1] = scale(read(1));
                    out[target * 3 + 2] = scale(read(2));

                    if (type === 6) a = read(3);
                    else if (transparency && transparency.length >= 6 && read16(0) === ((transparency[0] << 8) | transparency[1]) && read16(1) === ((transparency[2] << 8) | transparency[3]) && read16(2) === ((transparency[4] << 8) | transparency[5]))
                        a = 0;
                }

                if (alpha) alpha[target] = a;
            }
        }
    };

    if (!interlace) {
        place(null, width, height, applyPredictor(raw, { predictor: 15, colors: samples, bitsPerComponent: depth, columns: width }));
    } else {
        let at = 0;

        for (const pass of PASSES) {
            const pw = Math.ceil((width - pass[0]) / pass[2]);
            const ph = Math.ceil((height - pass[1]) / pass[3]);

            if (pw <= 0 || ph <= 0) continue;

            const size = ph * (1 + ((pw * bitsPerPixel + 7) >> 3));

            place(pass, pw, ph, applyPredictor(raw.subarray(at, at + size), { predictor: 15, colors: samples, bitsPerComponent: depth, columns: pw }));
            at += size;
        }
    }

    return { width, height, channels: color, data: out, alpha };
}

/**
 * What the pixels of a JPEG are, read from its header.
 *
 * @group Interface
 */
export interface JpegInfo {
    width: number;
    height: number;
    components: number;
    /**
     * The file carries an Adobe marker, so a four-component image is stored inverted.
     */
    adobe: boolean;
}

/**
 * Reads the size and components of a JPEG. Throws when the bytes are not one.
 *
 * @group Method
 */
export function readJpegInfo(bytes: Uint8Array): JpegInfo {
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Not a JPEG');

    let adobe = false;

    for (let at = 2; at + 4 < bytes.length;) {
        if (bytes[at] !== 0xff) {
            at++;

            continue;
        }

        const marker = bytes[at + 1];

        if (marker === 0xff) {
            at++;

            continue;
        }

        if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
            at += 2;

            continue;
        }

        const length = (bytes[at + 2] << 8) | bytes[at + 3];

        if (marker === 0xee && length >= 12 && String.fromCharCode(...bytes.subarray(at + 4, at + 9)) === 'Adobe') adobe = true;

        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
            return { height: (bytes[at + 5] << 8) | bytes[at + 6], width: (bytes[at + 7] << 8) | bytes[at + 8], components: bytes[at + 9], adobe };
        }

        at += 2 + length;
    }

    throw new Error('A JPEG without a frame header');
}

/**
 * Reads any picture the browser can, through a canvas: the way out for a file `decodePng` cannot read. Null when there is no canvas.
 *
 * @group Method
 */
export async function decodeWithBrowser(bytes: Uint8Array, mime: string): Promise<RasterImage | null> {
    if (typeof createImageBitmap === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;

    try {
        const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: mime }));
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const context = canvas.getContext('2d');

        if (!context) return null;

        context.drawImage(bitmap, 0, 0);

        const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const count = bitmap.width * bitmap.height;
        const data = new Uint8Array(count * 3);
        const alpha = new Uint8Array(count);
        let translucent = false;

        for (let i = 0; i < count; i++) {
            data[i * 3] = pixels[i * 4];
            data[i * 3 + 1] = pixels[i * 4 + 1];
            data[i * 3 + 2] = pixels[i * 4 + 2];
            alpha[i] = pixels[i * 4 + 3];

            if (alpha[i] !== 255) translucent = true;
        }

        return { width: bitmap.width, height: bitmap.height, channels: 3, data, alpha: translucent ? alpha : null };
    } catch {
        return null;
    }
}
