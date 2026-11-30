/**
 * Image XObjects and inline images: raw samples of any depth, stencil masks, colour-key, explicit and soft masks, and JPEG
 * through the browser. JPEG 2000, JBIG2 and CCITT are not decoded: they come out as a grey placeholder.
 */
import { loadColorSpace } from './pdf-colorspace';
import type { ColorSpaceContext, PdfColorSpace } from './pdf-colorspace';
import type { PdfDict, PdfStream } from './pdf-objects';
import type { PdfObject, PdfReader } from './pdf-objects';

/**
 * A decoded image, ready for `drawImage`. A stencil mask has only alpha and is painted in the current fill colour.
 *
 * @group Interface
 */
export interface DecodedImage {
    width: number;
    height: number;
    source: CanvasImageSource;
    stencil: boolean;
}

/**
 * What decoding an image needs besides its stream.
 *
 * @group Interface
 */
export interface ImageContext {
    reader: PdfReader;
    colorSpaces: ColorSpaceContext;
    resources: PdfDict | null;
    onUnsupported?: (feature: string) => void;
}

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/**
 * A canvas that does not need the DOM when the browser has `OffscreenCanvas`.
 *
 * @group Method
 */
export function createCanvas(width: number, height: number): Canvas {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);

    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    return canvas;
}

function context2d(canvas: Canvas): Context {
    return canvas.getContext('2d', { willReadFrequently: false }) as Context;
}

function numberArray(reader: PdfReader, value: PdfObject | undefined): number[] | null {
    const array = reader.resolve(value);

    return Array.isArray(array) ? array.map((v) => Number(reader.resolve(v)) || 0) : null;
}

function placeholder(): DecodedImage {
    const canvas = createCanvas(1, 1);
    const ctx = context2d(canvas);

    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, 1, 1);

    return { width: 1, height: 1, source: canvas, stencil: false };
}

function toCanvas(rgba: Uint8ClampedArray, width: number, height: number): Canvas {
    const canvas = createCanvas(width, height);

    context2d(canvas).putImageData(new ImageData(rgba as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);

    return canvas;
}

function sampleReader(data: Uint8Array, width: number, n: number, bpc: number): (row: number, out: Float64Array | Uint16Array) => void {
    const stride = Math.ceil((width * n * bpc) / 8);

    return (row, out) => {
        const base = row * stride;
        const count = width * n;

        if (bpc === 8) {
            for (let i = 0; i < count; i++) out[i] = data[base + i] ?? 0;
        } else if (bpc === 16) {
            for (let i = 0; i < count; i++) out[i] = ((data[base + i * 2] ?? 0) << 8) | (data[base + i * 2 + 1] ?? 0);
        } else {
            const mask = (1 << bpc) - 1;

            for (let i = 0; i < count; i++) {
                const bit = i * bpc;

                out[i] = ((data[base + (bit >> 3)] ?? 0) >> (8 - bpc - (bit & 7))) & mask;
            }
        }
    };
}

async function decodeSamples(ctx: ImageContext, stream: PdfStream, data: Uint8Array, stencil: boolean): Promise<{ width: number; height: number; rgba: Uint8ClampedArray; gray: boolean } | null> {
    const { reader } = ctx;
    const dict = stream.dict;
    const width = reader.getNumber(dict, 'Width') ?? 0;
    const height = reader.getNumber(dict, 'Height') ?? 0;

    if (width <= 0 || height <= 0 || width * height > 120_000_000) return null;

    const bpc = stencil ? 1 : (reader.getNumber(dict, 'BitsPerComponent') ?? 8);
    const space: PdfColorSpace | null = stencil ? null : await loadColorSpace(ctx.colorSpaces, dict.get('ColorSpace'), ctx.resources);
    const n = space ? space.n || 1 : 1;
    const decodeArray = numberArray(reader, dict.get('Decode'));
    const rgba = new Uint8ClampedArray(width * height * 4);
    const read = sampleReader(data, width, n, bpc);
    const row = bpc === 16 ? new Uint16Array(width * n) : new Float64Array(width * n);
    const maxValue = Math.pow(2, bpc) - 1;

    if (!space) {
        const invert = decodeArray ? decodeArray[0] === 1 : false;

        for (let y = 0; y < height; y++) {
            read(y, row);

            for (let x = 0; x < width; x++) {
                const bit = row[x] ? 1 : 0;
                const o = (y * width + x) * 4;

                // A 0 paints unless the Decode array turns that round.
                rgba[o + 3] = (bit === 0) !== invert ? 255 : 0;
            }
        }

        return { width, height, rgba, gray: true };
    }

    const decode = decodeArray && decodeArray.length >= n * 2 ? decodeArray : space.defaultDecode(bpc);
    const plain = !decodeArray;
    const key = numberArray(reader, dict.get('Mask'));
    const lut = n === 1 ? new Array<[number, number, number]>(maxValue + 1) : null;
    const comps = new Array<number>(n);

    if (lut) {
        for (let v = 0; v <= maxValue; v++) lut[v] = space.toRgb([decode[0] + (v * (decode[1] - decode[0])) / maxValue]);
    }

    const direct = plain && bpc === 8 && space.kind === 'DeviceRGB';

    for (let y = 0; y < height; y++) {
        read(y, row);

        for (let x = 0; x < width; x++) {
            const o = (y * width + x) * 4;
            const i = x * n;

            if (lut) {
                const c = lut[row[i]];

                rgba[o] = c[0];
                rgba[o + 1] = c[1];
                rgba[o + 2] = c[2];
            } else if (direct) {
                rgba[o] = row[i];
                rgba[o + 1] = row[i + 1];
                rgba[o + 2] = row[i + 2];
            } else {
                for (let k = 0; k < n; k++) comps[k] = decode[k * 2] + (row[i + k] * (decode[k * 2 + 1] - decode[k * 2])) / maxValue;

                const c = space.toRgb(comps);

                rgba[o] = c[0];
                rgba[o + 1] = c[1];
                rgba[o + 2] = c[2];
            }

            let alpha = 255;

            if (key && key.length >= n * 2) {
                let inside = true;

                for (let k = 0; k < n; k++) {
                    if (row[i + k] < key[k * 2] || row[i + k] > key[k * 2 + 1]) {
                        inside = false;
                        break;
                    }
                }

                if (inside) alpha = 0;
            }

            rgba[o + 3] = alpha;
        }
    }

    return { width, height, rgba, gray: space.kind === 'DeviceGray' };
}

async function bitmapOf(bytes: Uint8Array): Promise<ImageBitmap | null> {
    if (typeof createImageBitmap === 'undefined') return null;

    try {
        return await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }), { colorSpaceConversion: 'none', imageOrientation: 'none' });
    } catch {
        return null;
    }
}

async function maskAlpha(ctx: ImageContext, mask: PdfStream, soft: boolean): Promise<{ width: number; height: number; alpha: Uint8Array } | null> {
    const decoded = await ctx.reader.decodeStream(mask);

    if (decoded.imageFilter) {
        if (decoded.imageFilter !== 'DCTDecode') {
            ctx.onUnsupported?.(decoded.imageFilter.replace('Decode', ''));

            return null;
        }

        const bitmap = await bitmapOf(decoded.data);

        if (!bitmap) return null;

        const canvas = createCanvas(bitmap.width, bitmap.height);
        const c = context2d(canvas);

        c.drawImage(bitmap, 0, 0);

        const px = c.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const alpha = new Uint8Array(bitmap.width * bitmap.height);

        for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4];

        return { width: bitmap.width, height: bitmap.height, alpha };
    }

    const stencil = !soft;
    const samples = await decodeSamples(ctx, mask, decoded.data, stencil);

    if (!samples) return null;

    const alpha = new Uint8Array(samples.width * samples.height);

    // A stencil used as /Mask keeps the pixels it paints; a soft mask is a grey image whose level is the opacity.
    for (let i = 0; i < alpha.length; i++) alpha[i] = soft ? samples.rgba[i * 4] : samples.rgba[i * 4 + 3];

    return { width: samples.width, height: samples.height, alpha };
}

/**
 * Decodes an image stream. Never throws: an image that cannot be read gives null, and one that needs a codec that is not
 * here gives a grey placeholder and reports it through `onUnsupported`.
 *
 * @group Method
 */
export async function decodeImage(ctx: ImageContext, stream: PdfStream): Promise<DecodedImage | null> {
    try {
        const { reader } = ctx;
        const dict = stream.dict;
        const stencil = reader.resolve(dict.get('ImageMask')) === true;
        const decoded = await reader.decodeStream(stream);
        let width: number;
        let height: number;
        let rgba: Uint8ClampedArray | null = null;
        let bitmap: ImageBitmap | null = null;

        if (decoded.imageFilter) {
            if (decoded.imageFilter !== 'DCTDecode') {
                ctx.onUnsupported?.(decoded.imageFilter.replace('Decode', ''));

                return placeholder();
            }

            bitmap = await bitmapOf(decoded.data);

            if (!bitmap) {
                ctx.onUnsupported?.('JPEG');

                return placeholder();
            }

            width = bitmap.width;
            height = bitmap.height;
        } else {
            const samples = await decodeSamples(ctx, stream, decoded.data, stencil);

            if (!samples) return null;

            width = samples.width;
            height = samples.height;
            rgba = samples.rgba;
        }

        const softMask = reader.getStream(dict, 'SMask');
        const explicitMask = softMask ? null : reader.getStream(dict, 'Mask');

        if (stencil && rgba) return { width, height, source: toCanvas(rgba, width, height), stencil: true };

        let mask: { width: number; height: number; alpha: Uint8Array } | null = null;

        if (softMask) mask = await maskAlpha(ctx, softMask, true);
        else if (explicitMask) mask = await maskAlpha(ctx, explicitMask, false);

        if (bitmap && !mask) return { width, height, source: bitmap, stencil: false };

        if (!rgba) {
            const canvas = createCanvas(width, height);
            const c = context2d(canvas);

            c.drawImage(bitmap as ImageBitmap, 0, 0);
            rgba = c.getImageData(0, 0, width, height).data;
        }

        if (mask) {
            // The mask may have another size than the image: the finer of the two decides.
            const w = Math.max(width, mask.width);
            const h = Math.max(height, mask.height);

            if (w !== width || h !== height) {
                const scaled = new Uint8ClampedArray(w * h * 4);

                for (let y = 0; y < h; y++) {
                    for (let x = 0; x < w; x++) {
                        const s = (Math.floor((y * height) / h) * width + Math.floor((x * width) / w)) * 4;
                        const o = (y * w + x) * 4;

                        scaled[o] = rgba[s];
                        scaled[o + 1] = rgba[s + 1];
                        scaled[o + 2] = rgba[s + 2];
                        scaled[o + 3] = rgba[s + 3];
                    }
                }

                rgba = scaled;
                width = w;
                height = h;
            }

            for (let y = 0; y < height; y++) {
                const my = Math.floor((y * mask.height) / height) * mask.width;

                for (let x = 0; x < width; x++) {
                    const o = (y * width + x) * 4 + 3;

                    rgba[o] = (rgba[o] * mask.alpha[my + Math.floor((x * mask.width) / width)]) / 255;
                }
            }
        }

        return { width, height, source: toCanvas(rgba, width, height), stencil: false };
    } catch {
        return null;
    }
}
