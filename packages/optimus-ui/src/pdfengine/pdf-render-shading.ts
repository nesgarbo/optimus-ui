/**
 * Shadings: axial and radial ones become canvas gradients, function-based ones a small raster. Mesh shadings (types 4 to 7)
 * are reported as unsupported and painted flat in the average colour of their function-less fallback, a light grey.
 */
import { loadColorSpace } from './pdf-colorspace';
import type { ColorSpaceContext, PdfColorSpace } from './pdf-colorspace';
import { loadFunctions } from './pdf-functions';
import type { PdfFunction } from './pdf-functions';
import { PdfDict, PdfStream } from './pdf-objects';
import type { PdfObject, PdfReader } from './pdf-objects';

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/**
 * A shading ready to paint in its own coordinate space.
 *
 * @group Interface
 */
export interface Shading {
    type: number;
    space: PdfColorSpace;
    coords: number[];
    domain: number[];
    extend: [boolean, boolean];
    fn: PdfFunction | null;
    matrix: number[] | null;
    background: string | null;
    bbox: number[] | null;
}

function numbers(reader: PdfReader, value: PdfObject | undefined): number[] | null {
    const array = reader.resolve(value);

    return Array.isArray(array) ? array.map((v) => Number(reader.resolve(v)) || 0) : null;
}

/**
 * Reads a shading dictionary (or the stream of a mesh shading).
 *
 * @group Method
 */
export async function loadShading(colorSpaces: ColorSpaceContext, object: PdfObject | undefined, resources: PdfDict | null): Promise<Shading | null> {
    const reader = colorSpaces.reader;
    const resolved = reader.resolve(object);
    const dict = resolved instanceof PdfStream ? resolved.dict : resolved instanceof PdfDict ? resolved : null;

    if (!dict) return null;

    const type = reader.getNumber(dict, 'ShadingType') ?? 0;
    const space = await loadColorSpace(colorSpaces, dict.get('ColorSpace'), resources);
    const extend = reader.getArray(dict, 'Extend')?.map((v) => reader.resolve(v) === true) ?? [false, false];
    const bg = numbers(reader, dict.get('Background'));

    return {
        type,
        space,
        coords: numbers(reader, dict.get('Coords')) ?? [],
        domain: numbers(reader, dict.get('Domain')) ?? (type === 1 ? [0, 1, 0, 1] : [0, 1]),
        extend: [extend[0] ?? false, extend[1] ?? false],
        fn: await loadFunctions(reader, dict.get('Function')),
        matrix: numbers(reader, dict.get('Matrix')),
        background: bg ? css(space.toRgb(bg)) : null,
        bbox: numbers(reader, dict.get('BBox'))
    };
}

function css(rgb: number[]): string {
    return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
}

function addStops(gradient: CanvasGradient, shading: Shading): void {
    const [t0, t1] = shading.domain;
    const steps = 48;

    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const value = shading.fn ? shading.fn([t0 + t * (t1 - t0)]) : [t];

        gradient.addColorStop(t, css(shading.space.toRgb(value)));
    }
}

/**
 * Paints a shading over a large area of the current transform's space. The caller sets the transform to the shading's
 * space and the clip to what is to be painted. Returns false when the shading type is not supported.
 *
 * @group Method
 */
export function paintShading(ctx: Context, shading: Shading, withBackground: boolean): boolean {
    const big = 1e5;

    ctx.save();

    if (withBackground && shading.background) {
        ctx.fillStyle = shading.background;
        ctx.fillRect(-big, -big, 2 * big, 2 * big);
    }

    if (shading.bbox && shading.bbox.length === 4) {
        ctx.beginPath();
        ctx.rect(shading.bbox[0], shading.bbox[1], shading.bbox[2] - shading.bbox[0], shading.bbox[3] - shading.bbox[1]);
        ctx.clip();
    }

    let done = true;

    if (shading.type === 2 && shading.coords.length >= 4) {
        const [x0, y0, x1, y1] = shading.coords;
        const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
        const dx = x1 - x0;
        const dy = y1 - y0;

        addStops(gradient, shading);

        if (!shading.extend[0] || !shading.extend[1]) {
            // Keep the strip between the ends, plus what each extended side adds.
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            const from = shading.extend[0] ? -big : 0;
            const to = shading.extend[1] ? big : len;

            ctx.beginPath();
            ctx.moveTo(x0 + ux * from - uy * big, y0 + uy * from + ux * big);
            ctx.lineTo(x0 + ux * to - uy * big, y0 + uy * to + ux * big);
            ctx.lineTo(x0 + ux * to + uy * big, y0 + uy * to - ux * big);
            ctx.lineTo(x0 + ux * from + uy * big, y0 + uy * from - ux * big);
            ctx.closePath();
            ctx.clip();
        }

        ctx.fillStyle = gradient;
        ctx.fillRect(-big, -big, 2 * big, 2 * big);
    } else if (shading.type === 3 && shading.coords.length >= 6) {
        const [x0, y0, r0, x1, y1, r1] = shading.coords;
        const gradient = ctx.createRadialGradient(x0, y0, Math.max(r0, 0), x1, y1, Math.max(r1, 0));

        addStops(gradient, shading);

        if (!shading.extend[0] || !shading.extend[1]) {
            // The canvas always extends a gradient; clip to the circles it sweeps between the ends instead.
            ctx.beginPath();

            const from = shading.extend[0] ? -4 : 0;
            const to = shading.extend[1] ? 4 : 1;

            for (let i = 0; i <= 48; i++) {
                const t = from + ((to - from) * i) / 48;
                const r = Math.abs(r0 + (r1 - r0) * t);

                ctx.moveTo(x0 + (x1 - x0) * t + r, y0 + (y1 - y0) * t);
                ctx.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, 0, Math.PI * 2);
            }

            ctx.clip('nonzero');
        }

        ctx.fillStyle = gradient;
        ctx.fillRect(-big, -big, 2 * big, 2 * big);
    } else if (shading.type === 1 && shading.fn) {
        const [xmin, xmax, ymin, ymax] = shading.domain;
        const size = 96;
        const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size });
        const c = canvas.getContext('2d') as Context;
        const image = c.createImageData(size, size);

        for (let j = 0; j < size; j++) {
            for (let i = 0; i < size; i++) {
                const rgb = shading.space.toRgb(shading.fn([xmin + ((i + 0.5) / size) * (xmax - xmin), ymin + ((j + 0.5) / size) * (ymax - ymin)]));
                const o = (j * size + i) * 4;

                image.data[o] = rgb[0];
                image.data[o + 1] = rgb[1];
                image.data[o + 2] = rgb[2];
                image.data[o + 3] = 255;
            }
        }

        c.putImageData(image, 0, 0);

        const m = shading.matrix ?? [1, 0, 0, 1, 0, 0];

        ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
        ctx.drawImage(canvas, xmin, ymin, xmax - xmin, ymax - ymin);
    } else {
        ctx.fillStyle = '#d8d8d8';
        ctx.fillRect(-big, -big, 2 * big, 2 * big);
        done = false;
    }

    ctx.restore();

    return done;
}
