/**
 * The renderer of the PDF engine: draws a page of an opened document on a canvas, as it is shown (turned, cropped, on white
 * paper) with the appearance streams of its annotations.
 *
 * It draws with Canvas 2D only and has no dependencies. Form widgets are left out: the editor draws them as real inputs.
 */
import { PdfDict, PdfStream } from './pdf-objects';
import type { PdfObject, PdfReader } from './pdf-objects';
import { Interpreter, docCache } from './pdf-render-interp';
import type { RenderControl, RenderOptions } from './pdf-render-interp';

export type { RenderOptions } from './pdf-render-interp';

/** The most device pixels a canvas gets. Past it, a browser may refuse the canvas or draw nothing (about 16 million on iOS). */
export const MAX_CANVAS_PIXELS = 16_777_216;
/** The most device pixels a canvas gets along one side. */
export const MAX_CANVAS_SIDE = 16_384;

/**
 * A drawing that can be stopped.
 *
 * @group Interface
 */
export interface PageRender {
    promise: Promise<void>;
    cancel(): void;
}

function mediaView(page: { mediaBox: number[]; cropBox: number[] }): number[] {
    const [mx0, my0, mx1, my1] = page.mediaBox;
    const [cx0, cy0, cx1, cy1] = page.cropBox;
    const x0 = Math.max(mx0, cx0);
    const y0 = Math.max(my0, cy0);
    const x1 = Math.min(mx1, cx1);
    const y1 = Math.min(my1, cy1);

    return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : [cx0, cy0, cx1, cy1];
}

function pageMatrix(view: number[], rotate: number, s: number): number[] {
    const [x0, y0, x1, y1] = view;

    switch (rotate) {
        case 90:
            return [0, s, s, 0, -y0 * s, -x0 * s];
        case 180:
            return [-s, 0, 0, s, x1 * s, -y0 * s];
        case 270:
            return [0, -s, -s, 0, y1 * s, x1 * s];
        default:
            return [s, 0, 0, -s, -x0 * s, y1 * s];
    }
}

function numbers(reader: PdfReader, value: PdfObject | undefined): number[] {
    const array = reader.resolve(value);

    return Array.isArray(array) ? array.map((v) => Number(reader.resolve(v)) || 0) : [];
}

async function drawAnnotations(reader: PdfReader, interpreter: Interpreter, annotations: PdfDict[], base: number[]): Promise<void> {
    for (const annot of annotations) {
        if (interpreter.stopped) return;

        const subtype = reader.getName(annot, 'Subtype');
        const flags = reader.getNumber(annot, 'F') ?? 0;

        // Widgets are real inputs in the editor; hidden (2) and no-view (32) annotations are not shown.
        if (subtype === 'Widget' || subtype === 'Popup' || flags & 2 || flags & 32) continue;

        const ap = reader.getDict(annot, 'AP');
        let normal: PdfObject = ap ? reader.resolve(ap.get('N')) : null;

        if (normal instanceof PdfDict) {
            const state = reader.getName(annot, 'AS');

            normal = state ? reader.resolve(normal.get(state)) : null;
        }

        const rect = numbers(reader, annot.get('Rect'));

        if (!(normal instanceof PdfStream) || rect.length !== 4) continue;

        const bbox = numbers(reader, normal.dict.get('BBox'));
        const m = numbers(reader, normal.dict.get('Matrix'));
        const matrix = m.length === 6 ? m : [1, 0, 0, 1, 0, 0];

        if (bbox.length !== 4) continue;

        // The appearance's box, as its matrix moves it, is fitted to the annotation's rectangle.
        const xs: number[] = [];
        const ys: number[] = [];

        for (const [x, y] of [
            [bbox[0], bbox[1]],
            [bbox[2], bbox[1]],
            [bbox[0], bbox[3]],
            [bbox[2], bbox[3]]
        ]) {
            xs.push(matrix[0] * x + matrix[2] * y + matrix[4]);
            ys.push(matrix[1] * x + matrix[3] * y + matrix[5]);
        }

        const tx0 = Math.min(...xs);
        const tx1 = Math.max(...xs);
        const ty0 = Math.min(...ys);
        const ty1 = Math.max(...ys);
        const rx0 = Math.min(rect[0], rect[2]);
        const rx1 = Math.max(rect[0], rect[2]);
        const ry0 = Math.min(rect[1], rect[3]);
        const ry1 = Math.max(rect[1], rect[3]);
        const sx = tx1 - tx0 ? (rx1 - rx0) / (tx1 - tx0) : 1;
        const sy = ty1 - ty0 ? (ry1 - ry0) / (ty1 - ty0) : 1;
        const fit = [sx, 0, 0, sy, rx0 - tx0 * sx, ry0 - ty0 * sy];

        try {
            await interpreter.drawAnnotation(normal, fit, annot.get('OC'), base);
        } catch {
            // One broken appearance does not stop the others.
        }
    }
}

/**
 * Draws a page on a canvas. `scale` is CSS pixels per point; the canvas gets as many device pixels as the screen has.
 * The page is drawn as it is shown, so a page turned in the file comes out turned.
 *
 * The promise does not reject for a problem in the content: what cannot be drawn is skipped and reported through `options.onWarning`.
 *
 * @group Method
 */
export function renderPage(reader: PdfReader, index: number, canvas: HTMLCanvasElement, scale: number, pixelRatio = 1, options: RenderOptions = {}): PageRender {
    const control: RenderControl = { cancelled: false, deadline: Infinity, options, reported: new Set() };
    const promise = (async () => {
        const page = reader.page(index);
        const view = mediaView(page);
        const turned = page.rotate === 90 || page.rotate === 270;
        const pageWidth = turned ? view[3] - view[1] : view[2] - view[0];
        const pageHeight = turned ? view[2] - view[0] : view[3] - view[1];
        const wantedWidth = pageWidth * scale * pixelRatio;
        const wantedHeight = pageHeight * scale * pixelRatio;
        // A page that asks for more pixels than a canvas can have is drawn with fewer, and the browser stretches it.
        const limit = Math.min(1, Math.sqrt(MAX_CANVAS_PIXELS / Math.max(wantedWidth * wantedHeight, 1)), MAX_CANVAS_SIDE / Math.max(wantedWidth, wantedHeight, 1));

        if (control.cancelled) return;

        canvas.width = Math.max(Math.floor(wantedWidth * limit), 1);
        canvas.height = Math.max(Math.floor(wantedHeight * limit), 1);
        canvas.style.width = `${wantedWidth / pixelRatio}px`;
        canvas.style.height = `${wantedHeight / pixelRatio}px`;

        const ctx = canvas.getContext('2d');

        if (!ctx) return;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        control.deadline = performance.now() + (options.timeLimit ?? 30000);

        const base = pageMatrix(view, page.rotate, scale * pixelRatio * limit);
        const interpreter = new Interpreter(reader, docCache(reader), ctx, canvas.width, canvas.height, base, control);
        const parts: Uint8Array[] = [];

        for (const stream of page.contents) {
            try {
                parts.push((await reader.decodeStream(stream)).data, new Uint8Array([10]));
            } catch {
                options.onWarning?.('A content stream could not be decoded');
            }
        }

        const content = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
        let at = 0;

        for (const part of parts) {
            content.set(part, at);
            at += part.length;
        }

        await interpreter.run(content, page.resources);

        if (!control.cancelled) await drawAnnotations(reader, interpreter, page.annotations, base);

        if (!control.cancelled && performance.now() > control.deadline) options.onWarning?.('The page took too long to draw and was cut short');
    })().catch((error: unknown) => {
        options.onWarning?.(`The page could not be drawn: ${(error as Error)?.message ?? 'unknown error'}`);
    });

    return {
        promise,
        cancel() {
            control.cancelled = true;
        }
    };
}
