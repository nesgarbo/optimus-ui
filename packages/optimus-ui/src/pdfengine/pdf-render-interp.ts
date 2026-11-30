/**
 * The content stream interpreter: runs the operators of a page, a form XObject, a pattern cell or a Type 3 glyph
 * against a Canvas 2D context.
 *
 * It is built to keep going: an operator that fails, a resource that is missing or a feature that is not supported
 * is skipped and reported through `onWarning`, and the rest of the page still draws.
 */
import { loadColorSpace, DEVICE_CMYK, DEVICE_GRAY, DEVICE_RGB } from './pdf-colorspace';
import type { ColorSpaceContext, PdfColorSpace, Rgb } from './pdf-colorspace';
import { decodeImage, createCanvas } from './pdf-image';
import type { DecodedImage } from './pdf-image';
import { PdfDict, PdfName, PdfRef, PdfStream, PdfString } from './pdf-objects';
import type { PdfObject, PdfReader } from './pdf-objects';
import { parseContentStream } from './pdf-parser';
import { RenderFont } from './pdf-render-fonts';
import { loadShading, paintShading } from './pdf-render-shading';
import type { Shading } from './pdf-render-shading';

type Matrix = number[];
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Canvas = HTMLCanvasElement | OffscreenCanvas;

/**
 * Callbacks and limits of a rendering.
 *
 * @group Interface
 */
export interface RenderOptions {
    /**
     * Called with a short message when something on the page could not be drawn.
     */
    onWarning?: (message: string) => void;
    /**
     * Called once per feature the renderer does not support and drew as a placeholder (`JPX`, `JBIG2`, `CCITTFax`, `MeshShading`).
     */
    onUnsupported?: (feature: string) => void;
    /**
     * Milliseconds after which a page stops drawing. 30000 by default.
     */
    timeLimit?: number;
}

/**
 * State shared by an interpreter and the ones it starts.
 *
 * @group Interface
 */
export interface RenderControl {
    cancelled: boolean;
    deadline: number;
    options: RenderOptions;
    reported: Set<string>;
}

interface PatternPaint {
    kind: 'shading' | 'tiling';
    shading: Shading | null;
    stream: PdfStream | null;
    matrix: Matrix;
    color: string | null;
    resources: PdfDict | null;
    tile?: { canvas: Canvas; matrix: Matrix } | null;
}

interface Paint {
    css: string;
    pattern: PatternPaint | null;
}

interface GState {
    ctm: Matrix;
    fill: Paint;
    stroke: Paint;
    fillSpace: PdfColorSpace;
    strokeSpace: PdfColorSpace;
    lineWidth: number;
    lineCap: CanvasLineCap;
    lineJoin: CanvasLineJoin;
    miterLimit: number;
    dash: number[];
    dashPhase: number;
    fillAlpha: number;
    strokeAlpha: number;
    blend: GlobalCompositeOperation;
    font: RenderFont | null;
    fontSize: number;
    charSpace: number;
    wordSpace: number;
    hScale: number;
    leading: number;
    rise: number;
    renderMode: number;
}

interface Layer {
    depth: number;
    parent: Context;
    canvas: Canvas;
    mask: PdfDict;
    ctm: Matrix;
}

/**
 * What is cached for a document while pages are drawn from it.
 *
 * @group Interface
 */
export interface DocCache {
    colorSpaces: ColorSpaceContext;
    fonts: Map<unknown, Promise<RenderFont>>;
    images: Map<PdfStream, Promise<DecodedImage | null>>;
    patterns: Map<string, Promise<PatternPaint | null>>;
    hidden: Set<string> | null;
    hiddenBase: boolean;
    ocGroups: Set<string> | null;
}

const caches = new WeakMap<PdfReader, DocCache>();

/**
 * The cache of a document: fonts, images, colour spaces and the optional-content setup, shared by every page drawn.
 *
 * @group Method
 */
export function docCache(reader: PdfReader): DocCache {
    let cache = caches.get(reader);

    if (!cache) {
        cache = { colorSpaces: { reader, cache: new Map() }, fonts: new Map(), images: new Map(), patterns: new Map(), hidden: null, hiddenBase: false, ocGroups: null };
        caches.set(reader, cache);
    }

    return cache;
}

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const BLEND: Record<string, GlobalCompositeOperation> = {
    Normal: 'source-over',
    Compatible: 'source-over',
    Multiply: 'multiply',
    Screen: 'screen',
    Overlay: 'overlay',
    Darken: 'darken',
    Lighten: 'lighten',
    ColorDodge: 'color-dodge',
    ColorBurn: 'color-burn',
    HardLight: 'hard-light',
    SoftLight: 'soft-light',
    Difference: 'difference',
    Exclusion: 'exclusion',
    Hue: 'hue',
    Saturation: 'saturation',
    Color: 'color',
    Luminosity: 'luminosity'
};

function mul(m: Matrix, n: Matrix): Matrix {
    return [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
}

function invert(m: Matrix): Matrix {
    const det = m[0] * m[3] - m[1] * m[2] || 1e-12;

    return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
}

function scaleOf(m: Matrix): number {
    return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1e-6;
}

function css(rgb: Rgb): string {
    return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
}

function numbers(reader: PdfReader, value: PdfObject | undefined): number[] {
    const array = reader.resolve(value);

    return Array.isArray(array) ? array.map((v) => Number(reader.resolve(v)) || 0) : [];
}

function matrixOf(reader: PdfReader, value: PdfObject | undefined): Matrix {
    const m = numbers(reader, value);

    return m.length === 6 ? m : IDENTITY;
}

function black(): Paint {
    return { css: 'rgb(0,0,0)', pattern: null };
}

function initialState(ctm: Matrix): GState {
    return {
        ctm,
        fill: black(),
        stroke: black(),
        fillSpace: DEVICE_GRAY,
        strokeSpace: DEVICE_GRAY,
        lineWidth: 1,
        lineCap: 'butt',
        lineJoin: 'miter',
        miterLimit: 10,
        dash: [],
        dashPhase: 0,
        fillAlpha: 1,
        strokeAlpha: 1,
        blend: 'source-over',
        font: null,
        fontSize: 0,
        charSpace: 0,
        wordSpace: 0,
        hScale: 1,
        leading: 0,
        rise: 0,
        renderMode: 0
    };
}

async function yieldToEventLoop(): Promise<void> {
    const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;

    if (scheduler?.yield) await scheduler.yield();
    else await new Promise<void>((resolve) => setTimeout(resolve));
}

/**
 * Runs content streams against one canvas context.
 *
 * @group Interface
 */
export class Interpreter {
    private ctx: Context;
    private state: GState;
    private stack: GState[] = [];
    private path = new Path2D();
    private pendingClip: 'nonzero' | 'evenodd' | null = null;
    private resources: PdfDict | null = null;
    private patternBase: Matrix;
    private tm: Matrix = IDENTITY;
    private tlm: Matrix = IDENTITY;
    private textClip: Path2D | null = null;
    private hiddenDepth = 0;
    private marked: boolean[] = [];
    private layers: Layer[] = [];
    private depth = 0;
    private ignoreColor = false;
    private ops = 0;
    private lastYield = 0;

    constructor(
        private readonly reader: PdfReader,
        private readonly cache: DocCache,
        ctx: Context,
        private readonly width: number,
        private readonly height: number,
        base: Matrix,
        private readonly control: RenderControl
    ) {
        this.ctx = ctx;
        this.state = initialState(base);
        this.patternBase = base;
        this.lastYield = performance.now();
    }

    get stopped(): boolean {
        return this.control.cancelled || performance.now() > this.control.deadline;
    }

    private warn(message: string): void {
        if (!this.control.reported.has(message)) {
            this.control.reported.add(message);
            this.control.options.onWarning?.(message);
        }
    }

    private unsupported(feature: string): void {
        if (!this.control.reported.has(`u:${feature}`)) {
            this.control.reported.add(`u:${feature}`);
            this.control.options.onUnsupported?.(feature);
        }
    }

    private child(ctx: Context, base: Matrix): Interpreter {
        const child = new Interpreter(this.reader, this.cache, ctx, this.width, this.height, base, this.control);

        child.depth = this.depth + 1;

        return child;
    }

    private get visible(): boolean {
        return this.hiddenDepth === 0;
    }

    private resource(category: string, name: PdfObject | undefined): PdfObject | undefined {
        if (!(name instanceof PdfName) || !this.resources) return undefined;

        const dict = this.reader.getDict(this.resources, category);

        return dict?.get(name.value);
    }

    /**
     * Interprets a content stream with a set of resources.
     */
    async run(bytes: Uint8Array, resources: PdfDict | null): Promise<void> {
        const saved = this.resources;
        const baseDepth = this.stack.length;
        const baseLayers = this.layers.length;

        this.resources = resources;

        try {
            for (const op of parseContentStream(bytes)) {
                if (this.stopped) break;

                if (++this.ops % 64 === 0 && performance.now() - this.lastYield > 12) {
                    await yieldToEventLoop();
                    this.lastYield = performance.now();
                }

                try {
                    const pending = op.inlineImage ? this.inlineImage(op.inlineImage.dict, op.inlineImage.data) : this.execute(op.op, op.args);

                    if (pending) await pending;
                } catch (error) {
                    this.warn(`${op.op}: ${(error as Error)?.message ?? 'failed'}`);
                }
            }
        } finally {
            // A stream that leaves states open does not leak them into the one that called it.
            while (this.stack.length > baseDepth) this.restore();

            while (this.layers.length > baseLayers) await this.endLayer();

            this.resources = saved;
        }
    }

    private save(): void {
        this.ctx.save();
        this.stack.push(this.state);
        this.state = { ...this.state };
    }

    private restore(): void {
        const saved = this.stack.pop();

        if (!saved) return;

        this.ctx.restore();
        this.state = saved;
    }

    private execute(op: string, a: PdfObject[]): void | Promise<void> {
        const s = this.state;
        const n = (i: number): number => (typeof a[i] === 'number' ? (a[i] as number) : 0);

        switch (op) {
            case 'q':
                this.save();
                break;
            case 'Q': {
                const top = this.layers[this.layers.length - 1];

                if (top && top.depth >= this.stack.length) return this.endLayer().then(() => this.restore());

                this.restore();
                break;
            }
            case 'cm':
                s.ctm = mul([n(0), n(1), n(2), n(3), n(4), n(5)], s.ctm);
                break;
            case 'w':
                s.lineWidth = n(0);
                break;
            case 'J':
                s.lineCap = (['butt', 'round', 'square'] as const)[n(0)] ?? 'butt';
                break;
            case 'j':
                s.lineJoin = (['miter', 'round', 'bevel'] as const)[n(0)] ?? 'miter';
                break;
            case 'M':
                s.miterLimit = n(0);
                break;
            case 'd':
                s.dash = numbers(this.reader, a[0]);
                s.dashPhase = n(1);
                break;
            case 'gs':
                return this.extGState(a[0]);
            case 'm':
                this.path.moveTo(n(0), n(1));
                this.cx = n(0);
                this.cy = n(1);
                break;
            case 'l':
                this.path.lineTo(n(0), n(1));
                this.cx = n(0);
                this.cy = n(1);
                break;
            case 'c':
                this.path.bezierCurveTo(n(0), n(1), n(2), n(3), n(4), n(5));
                this.cx = n(4);
                this.cy = n(5);
                break;
            case 'v':
                this.path.bezierCurveTo(this.cx, this.cy, n(0), n(1), n(2), n(3));
                this.cx = n(2);
                this.cy = n(3);
                break;
            case 'y':
                this.path.bezierCurveTo(n(0), n(1), n(2), n(3), n(2), n(3));
                this.cx = n(2);
                this.cy = n(3);
                break;
            case 'h':
                this.path.closePath();
                break;
            case 're':
                this.path.rect(n(0), n(1), n(2), n(3));
                this.cx = n(0);
                this.cy = n(1);
                break;
            case 'S':
                this.paintPath(false, true, false);
                break;
            case 's':
                this.path.closePath();
                this.paintPath(false, true, false);
                break;
            case 'f':
            case 'F':
                return this.paintPath(true, false, false);
            case 'f*':
                return this.paintPath(true, false, true);
            case 'B':
                return this.paintPath(true, true, false);
            case 'B*':
                return this.paintPath(true, true, true);
            case 'b':
                this.path.closePath();

                return this.paintPath(true, true, false);
            case 'b*':
                this.path.closePath();

                return this.paintPath(true, true, true);
            case 'n':
                this.paintPath(false, false, false);
                break;
            case 'W':
                this.pendingClip = 'nonzero';
                break;
            case 'W*':
                this.pendingClip = 'evenodd';
                break;
            case 'g':
                s.fillSpace = DEVICE_GRAY;
                s.fill = { css: css(DEVICE_GRAY.toRgb([n(0)])), pattern: null };
                break;
            case 'G':
                s.strokeSpace = DEVICE_GRAY;
                s.stroke = { css: css(DEVICE_GRAY.toRgb([n(0)])), pattern: null };
                break;
            case 'rg':
                s.fillSpace = DEVICE_RGB;
                s.fill = { css: css(DEVICE_RGB.toRgb([n(0), n(1), n(2)])), pattern: null };
                break;
            case 'RG':
                s.strokeSpace = DEVICE_RGB;
                s.stroke = { css: css(DEVICE_RGB.toRgb([n(0), n(1), n(2)])), pattern: null };
                break;
            case 'k':
                s.fillSpace = DEVICE_CMYK;
                s.fill = { css: css(DEVICE_CMYK.toRgb([n(0), n(1), n(2), n(3)])), pattern: null };
                break;
            case 'K':
                s.strokeSpace = DEVICE_CMYK;
                s.stroke = { css: css(DEVICE_CMYK.toRgb([n(0), n(1), n(2), n(3)])), pattern: null };
                break;
            case 'cs':
                return this.setSpace(a[0], false);
            case 'CS':
                return this.setSpace(a[0], true);
            case 'sc':
            case 'scn':
                return this.setColor(a, false);
            case 'SC':
            case 'SCN':
                return this.setColor(a, true);
            case 'sh':
                return this.shade(a[0]);
            case 'Do':
                return this.invoke(a[0]);
            case 'BT':
                this.tm = this.tlm = IDENTITY;
                this.textClip = null;
                break;
            case 'ET':
                if (this.textClip) {
                    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
                    this.ctx.clip(this.textClip);
                    this.textClip = null;
                }

                break;
            case 'Tc':
                s.charSpace = n(0);
                break;
            case 'Tw':
                s.wordSpace = n(0);
                break;
            case 'Tz':
                s.hScale = n(0) / 100;
                break;
            case 'TL':
                s.leading = n(0);
                break;
            case 'Tr':
                s.renderMode = n(0);
                break;
            case 'Ts':
                s.rise = n(0);
                break;
            case 'Tf':
                s.fontSize = n(1);

                return this.setFont(a[0]);
            case 'Td':
                this.moveText(n(0), n(1));
                break;
            case 'TD':
                s.leading = -n(1);
                this.moveText(n(0), n(1));
                break;
            case 'Tm':
                this.tm = this.tlm = [n(0), n(1), n(2), n(3), n(4), n(5)];
                break;
            case 'T*':
                this.moveText(0, -s.leading);
                break;
            case 'Tj':
                return this.showText(a[0] instanceof PdfString ? a[0].bytes : new Uint8Array(0));
            case "'":
                this.moveText(0, -s.leading);

                return this.showText(a[0] instanceof PdfString ? a[0].bytes : new Uint8Array(0));
            case '"':
                s.wordSpace = n(0);
                s.charSpace = n(1);
                this.moveText(0, -s.leading);

                return this.showText(a[2] instanceof PdfString ? a[2].bytes : new Uint8Array(0));
            case 'TJ':
                return this.showArray(Array.isArray(a[0]) ? a[0] : []);
            case 'd0':
                break;
            case 'd1':
                // An uncoloured Type 3 glyph is painted in the colour that is current.
                this.ignoreColor = true;
                s.stroke = s.fill;
                break;
            case 'BMC':
                this.marked.push(false);
                break;
            case 'BDC': {
                let hidden = false;

                if (a[0] instanceof PdfName && a[0].value === 'OC') {
                    const raw = a[1] instanceof PdfName ? this.resource('Properties', a[1]) : a[1];

                    hidden = this.isHidden(raw);
                }

                this.marked.push(hidden);

                if (hidden) this.hiddenDepth++;

                break;
            }
            case 'EMC':
                if (this.marked.pop()) this.hiddenDepth--;

                break;
            default:
                break;
        }
    }

    private cx = 0;
    private cy = 0;

    private isHidden(raw: PdfObject | undefined): boolean {
        const reader = this.reader;
        const cache = this.cache;

        if (!cache.hidden) {
            cache.hidden = new Set();

            const props = reader.getDict(reader.catalog, 'OCProperties');
            const config = props && reader.getDict(props, 'D');
            const keys = (list: PdfObject[] | null): string[] => (list ?? []).map((r) => (r instanceof PdfRef ? r.key : ''));

            cache.hiddenBase = !!config && reader.getName(config, 'BaseState') === 'OFF';
            cache.ocGroups = new Set(keys(props ? reader.getArray(props, 'OCGs') : null));

            if (config) {
                for (const k of keys(reader.getArray(config, 'OFF'))) cache.hidden.add(k);

                if (cache.hiddenBase) {
                    cache.hidden = new Set(cache.ocGroups);

                    for (const k of keys(reader.getArray(config, 'ON'))) cache.hidden.delete(k);
                }
            }
        }

        if (!cache.hidden.size && !cache.hiddenBase) return false;

        const off = (ref: PdfObject | undefined): boolean => ref instanceof PdfRef && cache.hidden!.has(ref.key);

        if (raw instanceof PdfRef) {
            if (off(raw)) return true;

            const group = reader.resolve(raw);

            if (group instanceof PdfDict && reader.getName(group, 'Type') === 'OCMD') {
                const groups = group.get('OCGs');
                const list = Array.isArray(reader.resolve(groups)) ? (reader.resolve(groups) as PdfObject[]) : groups ? [groups] : [];
                const states = list.map((g) => !off(g));
                const policy = reader.getName(group, 'P') ?? 'AnyOn';

                if (!states.length) return false;
                if (policy === 'AllOn') return !states.every(Boolean);
                if (policy === 'AnyOff') return states.every(Boolean);
                if (policy === 'AllOff') return states.some(Boolean);

                return !states.some(Boolean);
            }
        }

        return false;
    }

    private moveText(tx: number, ty: number): void {
        this.tlm = mul([1, 0, 0, 1, tx, ty], this.tlm);
        this.tm = this.tlm;
    }

    private async setSpace(name: PdfObject, stroke: boolean): Promise<void> {
        const space = await loadColorSpace(this.cache.colorSpaces, name, this.resources);
        const paint: Paint = space.kind === 'Pattern' ? { css: 'rgb(0,0,0)', pattern: null } : { css: css(space.toRgb(space.initial)), pattern: null };

        if (stroke) {
            this.state.strokeSpace = space;
            this.state.stroke = paint;
        } else {
            this.state.fillSpace = space;
            this.state.fill = paint;
        }
    }

    private async setColor(args: PdfObject[], stroke: boolean): Promise<void> {
        if (this.ignoreColor) return;

        const space = stroke ? this.state.strokeSpace : this.state.fillSpace;
        const last = args[args.length - 1];
        let paint: Paint;

        if (last instanceof PdfName) {
            const comps = args.slice(0, -1).filter((v): v is number => typeof v === 'number');
            const color = comps.length && space.base ? css(space.base.toRgb(comps)) : null;
            const pattern = await this.loadPattern(last, color);

            paint = pattern ? { css: pattern.shading ? this.shadingFallback(pattern.shading) : (color ?? 'rgb(128,128,128)'), pattern } : { css: 'rgb(0,0,0)', pattern: null };
        } else {
            paint = { css: css(space.toRgb(args.filter((v): v is number => typeof v === 'number'))), pattern: null };
        }

        if (stroke) this.state.stroke = paint;
        else this.state.fill = paint;
    }

    private shadingFallback(shading: Shading): string {
        const [t0, t1] = shading.domain;

        return css(shading.space.toRgb(shading.fn ? shading.fn([(t0 + t1) / 2]) : [0.5]));
    }

    private loadPattern(name: PdfName, color: string | null): Promise<PatternPaint | null> {
        const raw = this.resource('Pattern', name);
        const key = `${raw instanceof PdfRef ? raw.key : raw ? 'x' : ''}|${color ?? ''}`;
        const cached = raw instanceof PdfRef ? this.cache.patterns.get(key) : undefined;

        if (cached) return cached;

        const promise = (async (): Promise<PatternPaint | null> => {
            const object = this.reader.resolve(raw);
            const dict = object instanceof PdfStream ? object.dict : object instanceof PdfDict ? object : null;

            if (!dict) return null;

            const matrix = matrixOf(this.reader, dict.get('Matrix'));

            if (this.reader.getNumber(dict, 'PatternType') === 2) {
                const shading = await loadShading(this.cache.colorSpaces, dict.get('Shading'), this.resources);

                return shading ? { kind: 'shading', shading, stream: null, matrix, color: null, resources: this.resources } : null;
            }

            return object instanceof PdfStream ? { kind: 'tiling', shading: null, stream: object, matrix, color, resources: this.resources } : null;
        })();

        if (raw instanceof PdfRef) this.cache.patterns.set(key, promise);

        return promise;
    }

    private async extGState(name: PdfObject): Promise<void> {
        const raw = this.resource('ExtGState', name);
        const dict = this.reader.resolve(raw);

        if (!(dict instanceof PdfDict)) return;

        const reader = this.reader;
        const s = this.state;

        for (const key of dict.keys()) {
            const value = reader.resolve(dict.get(key));

            switch (key) {
                case 'LW':
                    if (typeof value === 'number') s.lineWidth = value;

                    break;
                case 'LC':
                    s.lineCap = (['butt', 'round', 'square'] as const)[value as number] ?? s.lineCap;
                    break;
                case 'LJ':
                    s.lineJoin = (['miter', 'round', 'bevel'] as const)[value as number] ?? s.lineJoin;
                    break;
                case 'ML':
                    if (typeof value === 'number') s.miterLimit = value;

                    break;
                case 'D':
                    if (Array.isArray(value)) {
                        s.dash = numbers(reader, value[0]);
                        s.dashPhase = Number(reader.resolve(value[1])) || 0;
                    }

                    break;
                case 'CA':
                    if (typeof value === 'number') s.strokeAlpha = value;

                    break;
                case 'ca':
                    if (typeof value === 'number') s.fillAlpha = value;

                    break;
                case 'BM': {
                    const mode = Array.isArray(value) ? reader.resolve(value[0]) : value;

                    s.blend = (mode instanceof PdfName && BLEND[mode.value]) || 'source-over';
                    break;
                }
                case 'Font': {
                    if (Array.isArray(value)) {
                        s.fontSize = Number(reader.resolve(value[1])) || 0;
                        s.font = await this.fontFor(value[0]);
                    }

                    break;
                }
                case 'SMask':
                    if (value instanceof PdfDict) {
                        if (this.layers.length && this.layers[this.layers.length - 1].depth === this.stack.length) await this.endLayer();

                        this.beginLayer(value);
                    } else if (this.layers.length && this.layers[this.layers.length - 1].depth === this.stack.length) {
                        await this.endLayer();
                    }

                    break;
                default:
                    break;
            }
        }
    }

    private beginLayer(mask: PdfDict): void {
        const canvas = createCanvas(this.width, this.height);
        const ctx = canvas.getContext('2d') as Context;

        this.layers.push({ depth: this.stack.length, parent: this.ctx, canvas, mask, ctm: this.state.ctm });
        this.ctx = ctx;
    }

    private async endLayer(): Promise<void> {
        const layer = this.layers.pop();

        if (!layer) return;

        const inner = this.ctx;

        this.ctx = layer.parent;

        try {
            const alpha = await this.softMaskCanvas(layer.mask, layer.ctm);

            if (alpha) {
                inner.save();
                inner.setTransform(1, 0, 0, 1, 0, 0);
                inner.globalAlpha = 1;
                inner.globalCompositeOperation = 'destination-in';
                inner.drawImage(alpha as CanvasImageSource, 0, 0);
                inner.restore();
            }
        } catch {
            this.warn('SMask');
        }

        this.ctx.save();
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.globalAlpha = 1;
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.drawImage(layer.canvas as CanvasImageSource, 0, 0);
        this.ctx.restore();
    }

    private async softMaskCanvas(mask: PdfDict, ctm: Matrix): Promise<Canvas | null> {
        const reader = this.reader;
        const group = reader.getStream(mask, 'G');

        if (!group) return null;

        const luminosity = reader.getName(mask, 'S') === 'Luminosity';
        const canvas = createCanvas(this.width, this.height);
        const ctx = canvas.getContext('2d') as Context;

        if (luminosity) {
            const bc = numbers(reader, mask.get('BC'));
            const groupDict = reader.getDict(group.dict, 'Group');
            const space = groupDict?.get('CS') ? await loadColorSpace(this.cache.colorSpaces, groupDict.get('CS'), this.resources) : DEVICE_GRAY;

            ctx.fillStyle = bc.length ? css(space.toRgb(bc)) : '#000';
            ctx.fillRect(0, 0, this.width, this.height);
        }

        const inner = this.child(ctx, ctm);

        inner.resources = this.resources;
        inner.state.ctm = ctm;
        await inner.drawForm(group, null, true);

        const image = ctx.getImageData(0, 0, this.width, this.height);
        const px = image.data;

        if (luminosity) {
            for (let i = 0; i < px.length; i += 4) {
                px[i + 3] = Math.round(px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11);
                px[i] = px[i + 1] = px[i + 2] = 0;
            }
        } else {
            for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = 0;
        }

        const out = createCanvas(this.width, this.height);

        (out.getContext('2d') as Context).putImageData(image, 0, 0);

        return out;
    }

    private strokeStyle(): void {
        const s = this.state;
        const ctx = this.ctx;
        const paint = s.stroke;

        ctx.strokeStyle = paint.css;
        ctx.globalAlpha = s.strokeAlpha;
        ctx.globalCompositeOperation = s.blend;
        ctx.lineCap = s.lineCap;
        ctx.lineJoin = s.lineJoin;
        ctx.miterLimit = Math.max(s.miterLimit, 1);

        const scale = scaleOf(s.ctm);

        // A line thinner than a device pixel is drawn one pixel wide, as viewers do.
        ctx.lineWidth = Math.max(s.lineWidth, 1 / scale);

        const dash = s.dash.length && s.dash.some((d) => d > 0) ? s.dash : [];

        ctx.setLineDash(dash.length % 2 ? [...dash, ...dash] : dash);
        ctx.lineDashOffset = s.dashPhase;
    }

    private fillWith(draw: (style: string | CanvasPattern) => void, clipPath: Path2D | null, rule: CanvasFillRule, at: Matrix = this.state.ctm): void | Promise<void> {
        const s = this.state;
        const ctx = this.ctx;
        const paint = s.fill;

        ctx.globalAlpha = s.fillAlpha;
        ctx.globalCompositeOperation = s.blend;

        const pattern = paint.pattern;

        if (pattern?.kind === 'shading' && pattern.shading && clipPath) {
            ctx.save();
            ctx.setTransform(at[0], at[1], at[2], at[3], at[4], at[5]);
            ctx.clip(clipPath, rule);

            const m = mul(pattern.matrix, this.patternBase);

            ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);

            if (!paintShading(ctx, pattern.shading, true)) this.unsupported('MeshShading');

            ctx.restore();

            return;
        }

        if (pattern?.kind === 'tiling') {
            return this.tileFor(pattern).then((tile) => {
                const fillPattern = tile ? ctx.createPattern(tile.canvas as CanvasImageSource, 'repeat') : null;

                if (tile && fillPattern) {
                    // The tile maps to the pattern space, which maps to the device; the pattern is applied in the space the fill is in.
                    ctx.globalAlpha = s.fillAlpha;
                    ctx.globalCompositeOperation = s.blend;
                    fillPattern.setTransform(new DOMMatrix(mul(tile.matrix, mul(mul(pattern.matrix, this.patternBase), invert(at)))));
                    draw(fillPattern);
                } else {
                    draw(paint.css);
                }
            });
        }

        draw(paint.css);
    }

    private async tileFor(pattern: PatternPaint): Promise<{ canvas: Canvas; matrix: Matrix } | null> {
        if (pattern.tile !== undefined) return pattern.tile;

        const stream = pattern.stream as PdfStream;
        const dict = stream.dict;
        const reader = this.reader;
        const bbox = numbers(reader, dict.get('BBox'));
        const xstep = reader.getNumber(dict, 'XStep') || bbox[2] - bbox[0];
        const ystep = reader.getNumber(dict, 'YStep') || bbox[3] - bbox[1];

        pattern.tile = null;

        if (bbox.length !== 4 || !xstep || !ystep || this.depth > 4) return null;

        const device = mul(pattern.matrix, this.patternBase);
        const sx = Math.hypot(device[0], device[1]);
        const sy = Math.hypot(device[2], device[3]);
        const tw = Math.min(Math.max(Math.ceil(Math.abs(xstep) * sx), 1), 4096);
        const th = Math.min(Math.max(Math.ceil(Math.abs(ystep) * sy), 1), 4096);
        const canvas = createCanvas(tw, th);
        const ctx = canvas.getContext('2d') as Context;
        const kx = tw / Math.abs(xstep);
        const ky = th / Math.abs(ystep);
        const inner = this.child(ctx, [kx, 0, 0, ky, -bbox[0] * kx, -bbox[1] * ky]);

        inner.ignoreColor = this.reader.getNumber(dict, 'PaintType') === 2;

        if (inner.ignoreColor && pattern.color) {
            inner.state.fill = { css: pattern.color, pattern: null };
            inner.state.stroke = { css: pattern.color, pattern: null };
        }

        const resources = reader.getDict(dict, 'Resources') ?? pattern.resources;
        const { data } = await reader.decodeStream(stream);

        ctx.beginPath();
        ctx.rect(0, 0, (bbox[2] - bbox[0]) * kx, (bbox[3] - bbox[1]) * ky);
        ctx.clip();
        await inner.run(data, resources);

        pattern.tile = { canvas, matrix: [Math.abs(xstep) / tw, 0, 0, Math.abs(ystep) / th, bbox[0], bbox[1]] };

        return pattern.tile;
    }

    private paintPath(fill: boolean, stroke: boolean, evenOdd: boolean): void | Promise<void> {
        const path = this.path;
        const clip = this.pendingClip;
        const rule: CanvasFillRule = evenOdd ? 'evenodd' : 'nonzero';

        this.path = new Path2D();
        this.pendingClip = null;

        const finish = (): void => {
            if (clip) {
                this.ctx.setTransform(...(this.state.ctm as [number, number, number, number, number, number]));
                this.ctx.clip(path, clip);
            }
        };

        if (!this.visible || (!fill && !stroke)) {
            finish();

            return;
        }

        const ctx = this.ctx;

        ctx.setTransform(...(this.state.ctm as [number, number, number, number, number, number]));

        const strokeIt = (): void => {
            if (!stroke) return;

            this.strokeStyle();
            ctx.setTransform(...(this.state.ctm as [number, number, number, number, number, number]));
            ctx.stroke(path);
        };

        if (fill) {
            const done = (): void => {
                strokeIt();
                finish();
            };
            const pending = this.fillWith(
                (style) => {
                    ctx.fillStyle = style;
                    ctx.setTransform(...(this.state.ctm as [number, number, number, number, number, number]));
                    ctx.fill(path, rule);
                },
                path,
                rule
            );

            if (pending) return pending.then(done);

            done();

            return;
        }

        strokeIt();
        finish();
    }

    private async shade(name: PdfObject): Promise<void> {
        if (!this.visible) return;

        const raw = this.resource('Shading', name);
        const shading = await loadShading(this.cache.colorSpaces, raw, this.resources);

        if (!shading) return;

        const ctx = this.ctx;

        ctx.save();
        ctx.globalAlpha = this.state.fillAlpha;
        ctx.globalCompositeOperation = this.state.blend;
        ctx.setTransform(...(this.state.ctm as [number, number, number, number, number, number]));

        if (!paintShading(ctx, shading, false)) this.unsupported('MeshShading');

        ctx.restore();
    }

    private fontFor(raw: PdfObject | undefined): Promise<RenderFont | null> {
        const resolved = this.reader.resolve(raw);

        if (!(resolved instanceof PdfDict)) return Promise.resolve(null);

        const key = raw instanceof PdfRef ? raw.key : resolved;
        let promise = this.cache.fonts.get(key);

        if (!promise) {
            promise = RenderFont.load(this.reader, resolved);
            this.cache.fonts.set(key, promise);
        }

        return promise;
    }

    private async setFont(name: PdfObject): Promise<void> {
        this.state.font = await this.fontFor(this.resource('Font', name));
    }

    private showArray(items: PdfObject[]): void | Promise<void> {
        const s = this.state;
        let chain: Promise<void> | null = null;

        for (const item of items) {
            const step = (): void | Promise<void> => {
                if (item instanceof PdfString) return this.showText(item.bytes);

                if (typeof item === 'number') {
                    const shift = (-item / 1000) * s.fontSize;

                    this.tm = mul(s.font?.vertical ? [1, 0, 0, 1, 0, shift] : [1, 0, 0, 1, shift * s.hScale, 0], this.tm);
                }
            };

            if (chain) {
                chain = chain.then(step);
            } else {
                const r = step();

                if (r) chain = r;
            }
        }

        return chain ?? undefined;
    }

    private showText(bytes: Uint8Array): void | Promise<void> {
        const s = this.state;
        const font = s.font;

        if (!font || !bytes.length) return;

        const glyphs = font.glyphs(bytes);
        const mode = s.renderMode;
        const vertical = font.vertical;
        const pending: Promise<void>[] = [];

        for (const g of glyphs) {
            if (this.visible && mode !== 3) {
                const result = this.drawGlyph(font, g);

                if (result) pending.push(result);
            }

            const spacing = s.charSpace + (g.isSpace ? s.wordSpace : 0);

            if (vertical) this.tm = mul([1, 0, 0, 1, 0, (g.w1 / 1000) * s.fontSize + spacing], this.tm);
            else this.tm = mul([1, 0, 0, 1, ((g.width / 1000) * s.fontSize + spacing) * s.hScale, 0], this.tm);
        }

        if (pending.length) return Promise.all(pending).then(() => undefined);
    }

    private drawGlyph(font: RenderFont, g: import('./pdf-render-fonts').GlyphInfo): void | Promise<void> {
        const s = this.state;
        const ctx = this.ctx;
        const mode = s.renderMode;
        let text: Matrix = mul([s.fontSize * s.hScale, 0, 0, s.fontSize, 0, s.rise], mul(this.tm, s.ctm));

        if (font.vertical) text = mul([1, 0, 0, 1, -g.vx / 1000, -g.vy / 1000], text);

        const fillIt = mode === 0 || mode === 2 || mode === 4 || mode === 6;
        const strokeIt = mode === 1 || mode === 2 || mode === 5 || mode === 6;
        const clipIt = mode >= 4;

        if (font.kind === 'type3') return this.drawType3(font, g, text);

        let m: Matrix;
        let path: Path2D | null = g.path;

        if (font.kind === 'path') {
            m = mul(font.fontMatrix, text);
        } else {
            if (!g.text) return;

            const family = font.css;
            const css = `${family.italic ? 'italic ' : ''}${family.weight} 100px ${family.family}`;

            ctx.font = css;

            const natural = ctx.measureText(g.text).width * 10;
            const squeeze = g.isSpace || !natural || !g.width ? 1 : Math.min(Math.max(g.width / natural, 0.5), 2);

            m = mul([0.01 * squeeze, 0, 0, -0.01, 0, 0], text);
            path = null;
        }

        if (!path && font.kind === 'path') return;

        const apply = (): void => ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);

        if (fillIt) {
            const pending = this.fillWith(
                (style) => {
                    ctx.fillStyle = style;
                    apply();

                    if (path) ctx.fill(path);
                    else ctx.fillText(g.text as string, 0, 0);
                },
                null,
                'nonzero',
                m
            );

            if (pending) return pending.then(() => this.afterGlyph(strokeIt, clipIt, path, g, m));
        }

        this.afterGlyph(strokeIt, clipIt, path, g, m);
    }

    private afterGlyph(strokeIt: boolean, clipIt: boolean, path: Path2D | null, g: import('./pdf-render-fonts').GlyphInfo, m: Matrix): void {
        const ctx = this.ctx;

        if (strokeIt) {
            this.strokeStyle();
            ctx.lineDashOffset = this.state.dashPhase;
            ctx.lineWidth = (this.state.lineWidth * scaleOf(this.state.ctm)) / scaleOf(m);
            ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
            ctx.setLineDash([]);

            if (path) ctx.stroke(path);
            else ctx.strokeText(g.text as string, 0, 0);
        }

        if (clipIt && path) {
            this.textClip ??= new Path2D();
            this.textClip.addPath(path, new DOMMatrix(m));
        }
    }

    private async drawType3(font: RenderFont, g: import('./pdf-render-fonts').GlyphInfo, text: Matrix): Promise<void> {
        if (!g.charProc || this.depth > 6) return;

        const { data } = await this.reader.decodeStream(g.charProc);
        const saved = this.state;
        const savedIgnore = this.ignoreColor;
        const savedTm = this.tm;
        const savedTlm = this.tlm;

        this.save();
        this.state.ctm = mul(font.fontMatrix, text);
        this.state.lineWidth = 1;
        this.depth++;

        try {
            await this.run(data, font.type3Resources ?? this.resources);
        } finally {
            this.depth--;
            this.restore();
            this.state = saved;
            this.ignoreColor = savedIgnore;
            this.tm = savedTm;
            this.tlm = savedTlm;
            this.path = new Path2D();
        }
    }

    private async invoke(name: PdfObject): Promise<void> {
        const raw = this.resource('XObject', name);
        const object = this.reader.resolve(raw);

        if (!(object instanceof PdfStream)) return;

        if (this.isHidden(object.dict.get('OC'))) return;

        const subtype = this.reader.getName(object.dict, 'Subtype');

        if (subtype === 'Image') {
            if (this.visible) await this.drawImage(object);
        } else if (subtype === 'Form' || subtype === 'PS' || !subtype) {
            await this.drawForm(object, null, false);
        }
    }

    /**
     * Draws a form XObject. `extra` is the matrix an annotation adds in front of the form's own.
     */
    async drawForm(form: PdfStream, extra: Matrix | null, asMask: boolean): Promise<void> {
        if (this.depth > 12) return;

        const reader = this.reader;
        const dict = form.dict;
        const group = reader.getDict(dict, 'Group');
        const s = this.state;
        const needsLayer = !asMask && !!group && (s.fillAlpha < 1 || s.blend !== 'source-over') && this.visible;
        const alpha = s.fillAlpha;
        const blend = s.blend;
        const { data } = await reader.decodeStream(form);
        const resources = reader.getDict(dict, 'Resources') ?? this.resources;
        const savedPath = this.path;
        const savedPattern = this.patternBase;
        const savedTm = this.tm;
        const savedTlm = this.tlm;
        const parent = this.ctx;
        let layerCanvas: Canvas | null = null;

        if (needsLayer) {
            layerCanvas = createCanvas(this.width, this.height);
            this.ctx = layerCanvas.getContext('2d') as Context;
        }

        this.save();
        this.depth++;
        this.path = new Path2D();

        if (needsLayer) {
            this.state.fillAlpha = 1;
            this.state.strokeAlpha = 1;
            this.state.blend = 'source-over';
        }

        try {
            const start = extra ? mul(extra, this.state.ctm) : this.state.ctm;

            this.state.ctm = mul(matrixOf(reader, dict.get('Matrix')), start);
            this.patternBase = this.state.ctm;

            const bbox = numbers(reader, dict.get('BBox'));

            if (bbox.length === 4) {
                const clip = new Path2D();

                clip.rect(bbox[0], bbox[1], bbox[2] - bbox[0], bbox[3] - bbox[1]);
                this.ctx.setTransform(...(this.state.ctm as [number, number, number, number, number, number]));
                this.ctx.clip(clip);
            }

            await this.run(data, resources);
        } finally {
            this.depth--;
            this.restore();
            this.path = savedPath;
            this.patternBase = savedPattern;
            this.tm = savedTm;
            this.tlm = savedTlm;
            this.ctx = parent;
        }

        if (layerCanvas) {
            parent.save();
            parent.setTransform(1, 0, 0, 1, 0, 0);
            parent.globalAlpha = alpha;
            parent.globalCompositeOperation = blend;
            parent.drawImage(layerCanvas as CanvasImageSource, 0, 0);
            parent.restore();
        }
    }

    /**
     * Draws the appearance stream of an annotation, fitted by `fit`, unless its optional content is hidden.
     */
    async drawAnnotation(appearance: PdfStream, fit: Matrix, oc: PdfObject | undefined, base: Matrix): Promise<void> {
        if (this.isHidden(oc)) return;

        this.state = initialState(base);
        await this.drawForm(appearance, fit, false);
    }

    private imageContext(): import('./pdf-image').ImageContext {
        return { reader: this.reader, colorSpaces: this.cache.colorSpaces, resources: this.resources, onUnsupported: (f) => this.unsupported(f) };
    }

    private async drawImage(stream: PdfStream): Promise<void> {
        let promise = this.cache.images.get(stream);

        if (!promise) {
            promise = decodeImage(this.imageContext(), stream);
            this.cache.images.set(stream, promise);
        }

        await this.paintImage(await promise);
    }

    private async inlineImage(dict: PdfDict, data: Uint8Array): Promise<void> {
        if (!this.visible) return;

        await this.paintImage(await decodeImage(this.imageContext(), new PdfStream(dict, data)));
    }

    private async paintImage(image: DecodedImage | null): Promise<void> {
        if (!image) return;

        const s = this.state;
        const ctx = this.ctx;
        let source = image.source;

        if (image.stencil) {
            const tint = createCanvas(image.width, image.height);
            const t = tint.getContext('2d') as Context;

            t.fillStyle = s.fill.css;
            t.fillRect(0, 0, image.width, image.height);
            t.globalCompositeOperation = 'destination-in';
            t.drawImage(image.source, 0, 0);
            source = tint as CanvasImageSource;
        }

        ctx.save();
        ctx.globalAlpha = s.fillAlpha;
        ctx.globalCompositeOperation = s.blend;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.setTransform(...(mul([1, 0, 0, -1, 0, 1], s.ctm) as [number, number, number, number, number, number]));
        ctx.drawImage(source, 0, 0, 1, 1);
        ctx.restore();
    }
}
