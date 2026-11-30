/**
 * Helpers of the renderer's tests: they draw a PDF with the renderer and, as an independent oracle, with pdf.js, and compare.
 * Not part of the library.
 */
import { PdfDocument } from './pdf-document';
import { renderPage } from './pdf-render';
import type { RenderOptions } from './pdf-render';

export interface Shot {
    width: number;
    height: number;
    data: Uint8ClampedArray;
}

export function shot(canvas: HTMLCanvasElement): Shot {
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);

    return { width: image.width, height: image.height, data: image.data };
}

export async function drawWithEngine(bytes: Uint8Array, scale = 1, options: RenderOptions = {}, index = 0): Promise<Shot> {
    const doc = await PdfDocument.load(bytes.slice());
    const canvas = document.createElement('canvas');

    await renderPage(doc, index, canvas, scale, 1, options).promise;

    return shot(canvas);
}

export async function drawWithPdfJs(bytes: Uint8Array, scale = 1): Promise<Shot> {
    const lib = await import('pdfjs-dist');

    // @ts-ignore -- the worker has no types
    await import('pdfjs-dist/build/pdf.worker.mjs');

    const doc = await lib.getDocument({ data: bytes.slice(), useSystemFonts: true }).promise;
    const page = await doc.getPage(1);
    const canvas = document.createElement('canvas');
    const viewport = page.getViewport({ scale });

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvas, viewport, annotationMode: lib.AnnotationMode.ENABLE_FORMS }).promise;
    await doc.loadingTask.destroy();

    return shot(canvas);
}

export function pixelAt(s: Shot, x: number, y: number): [number, number, number] {
    const o = (Math.round(y) * s.width + Math.round(x)) * 4;

    return [s.data[o], s.data[o + 1], s.data[o + 2]];
}

export function near(got: ArrayLike<number>, want: number[], tolerance = 24): boolean {
    return want.every((w, i) => Math.abs(got[i] - w) <= tolerance);
}

/** Mean absolute difference per channel after both are averaged in blocks, which forgives different antialiasing. */
export function difference(a: Shot, b: Shot, block = 4): number {
    const w = Math.min(a.width, b.width);
    const h = Math.min(a.height, b.height);
    let total = 0;
    let count = 0;

    for (let by = 0; by + block <= h; by += block) {
        for (let bx = 0; bx + block <= w; bx += block) {
            for (let c = 0; c < 3; c++) {
                let sa = 0;
                let sb = 0;

                for (let y = 0; y < block; y++) {
                    for (let x = 0; x < block; x++) {
                        sa += a.data[((by + y) * a.width + bx + x) * 4 + c];
                        sb += b.data[((by + y) * b.width + bx + x) * 4 + c];
                    }
                }

                total += Math.abs(sa - sb) / (block * block);
                count++;
            }
        }
    }

    return count ? total / count : 0;
}

/** The share of pixels that are not white. */
export function inkShare(s: Shot): number {
    let ink = 0;

    for (let i = 0; i < s.data.length; i += 4) if (s.data[i] < 240 || s.data[i + 1] < 240 || s.data[i + 2] < 240) ink++;

    return ink / (s.data.length / 4);
}
