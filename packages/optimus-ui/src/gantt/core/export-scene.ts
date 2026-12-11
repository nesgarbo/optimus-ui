/**
 * The portable scene of visual output: pages made of clipped layers of `GanttExportNode`s, and the validation shared by every backend
 * (colors, path commands, fonts, assets, finite geometry). Nodes carry no DOM or executable content.
 */
import type { GanttAssetSource, GanttDiagnostic, GanttExportNode } from '@openng/optimus-ui/types/gantt';
import { diagnostic } from './io-util';
import { classify, firstUnsupported, missingGlyph, type FontInfo } from './export-font';

export interface Box {
    readonly height: number;
    readonly width: number;
    readonly x: number;
    readonly y: number;
}

export interface Layer {
    readonly clip: Box | null;
    readonly nodes: readonly GanttExportNode[];
}

export interface PageLink {
    readonly box: Box;
    /** 1-based page index inside the document. */
    readonly page: number;
}

export interface PageScene {
    readonly background: string | null;
    readonly height: number;
    readonly index: number;
    readonly kind: 'appendix' | 'chart';
    readonly layers: readonly Layer[];
    readonly links: readonly PageLink[];
    readonly title: string;
    readonly width: number;
}

export interface SceneEnvironment {
    readonly assets: ReadonlyMap<string, GanttAssetSource>;
    readonly fonts: ReadonlyMap<string, FontInfo>;
    readonly format: 'svg' | 'png' | 'jpeg' | 'pdf';
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Colors                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type Rgb = readonly [number, number, number];

const NAMED: Readonly<Record<string, Rgb>> = {
    aqua: [0, 255, 255],
    black: [0, 0, 0],
    blue: [0, 0, 255],
    cyan: [0, 255, 255],
    fuchsia: [255, 0, 255],
    gray: [128, 128, 128],
    green: [0, 128, 0],
    grey: [128, 128, 128],
    lime: [0, 255, 0],
    magenta: [255, 0, 255],
    maroon: [128, 0, 0],
    navy: [0, 0, 128],
    olive: [128, 128, 0],
    orange: [255, 165, 0],
    purple: [128, 0, 128],
    red: [255, 0, 0],
    silver: [192, 192, 192],
    teal: [0, 128, 128],
    white: [255, 255, 255],
    yellow: [255, 255, 0]
};

/** Opaque `#RGB`, `#RRGGBB` or a basic named color. Everything else (alpha, functions, variables) is null. */
export function parseColor(text: unknown): Rgb | null {
    if (typeof text !== 'string') return null;
    const value = text.trim().toLowerCase();
    const named = NAMED[value];
    if (named) return named;
    const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(value);
    if (short) return [parseInt(short[1]! + short[1]!, 16), parseInt(short[2]! + short[2]!, 16), parseInt(short[3]! + short[3]!, 16)];
    const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(value);
    return long ? [parseInt(long[1]!, 16), parseInt(long[2]!, 16), parseInt(long[3]!, 16)] : null;
}

/** The CSS form of a validated color: lower-case `#rrggbb`. */
export const cssColor = (rgb: Rgb): string => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;

/** SVG, PNG and JPEG also accept `transparent`/`none` for fills and numeric `rgb()`/`rgba()`; they never accept `url()` or `var()`. */
export function looseColor(text: unknown): string | null {
    if (typeof text !== 'string') return null;
    const value = text.trim();
    if (value === 'transparent' || value === 'none') return value;
    const strict = parseColor(value);
    if (strict) return cssColor(strict);
    return /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/i.test(value) ? value.replace(/\s+/g, '') : null;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Paths                                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type PathSegment =
    | { readonly c: 'M' | 'L'; readonly v: readonly [number, number] }
    | { readonly c: 'H' | 'V'; readonly v: readonly [number] }
    | { readonly c: 'C'; readonly v: readonly [number, number, number, number, number, number] }
    | { readonly c: 'Z'; readonly v: readonly [] };

const ARITY: Readonly<Record<string, number>> = { C: 6, H: 1, L: 2, M: 2, V: 1, Z: 0 };

/** Parses the absolute path commands M, L, H, V, C and Z. Returns a message for anything else. */
export function parsePath(d: string): { readonly ok: true; readonly segments: readonly PathSegment[] } | { readonly message: string; readonly ok: false } {
    const tokens = d.match(/[A-Za-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g);
    if (!tokens || tokens.join('').length < d.replace(/[\s,]/g, '').length) return { message: 'The path contains characters outside the command and number grammar.', ok: false };
    const segments: PathSegment[] = [];
    let at = 0;
    let command = '';
    while (at < tokens.length) {
        const token = tokens[at] as string;
        if (/^[A-Za-z]$/.test(token)) {
            if (!(token in ARITY)) return { message: `Path command ${token} is not supported; use M, L, H, V, C and Z.`, ok: false };
            command = token;
            at++;
            if (command === 'Z') {
                segments.push({ c: 'Z', v: [] });
                continue;
            }
        } else if (command === '' || command === 'Z') {
            return { message: 'The path has numbers without a command.', ok: false };
        }
        const arity = ARITY[command] as number;
        const values: number[] = [];
        for (let i = 0; i < arity; i++) {
            const number = Number(tokens[at + i]);
            if (!Number.isFinite(number) || /^[A-Za-z]$/.test(tokens[at + i] ?? 'x')) return { message: `Path command ${command} needs ${arity} numbers.`, ok: false };
            values.push(number);
        }
        at += arity;
        segments.push({ c: command, v: values } as unknown as PathSegment);
        if (command === 'M') command = 'L';
    }
    if (segments.length && segments[0]!.c !== 'M') return { message: 'A path starts with M.', ok: false };
    return { ok: true, segments };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Images                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type ImageInfo =
    | { readonly bytes: Uint8Array; readonly components: 1 | 3; readonly format: 'jpeg'; readonly height: number; readonly width: number }
    | { readonly bytes: Uint8Array; readonly components: 1 | 3; readonly data: Uint8Array; readonly format: 'png'; readonly height: number; readonly width: number };

/** Reads a complete JPEG (baseline or progressive, gray or YCbCr) or a noninterlaced 8-bit gray/RGB PNG without palette or alpha. */
export function inspectImage(asset: GanttAssetSource): { readonly image: ImageInfo; readonly ok: true } | { readonly message: string; readonly ok: false } {
    const bytes = asset.bytes;
    if (!(bytes instanceof Uint8Array)) return { message: `Asset ${asset.id} has no bytes.`, ok: false };
    if (asset.mediaType === 'image/jpeg') {
        if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return { message: `Asset ${asset.id} is not a JPEG file.`, ok: false };
        if (bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) return { message: `Asset ${asset.id} is an incomplete JPEG file.`, ok: false };
        let at = 2;
        while (at + 4 < bytes.length) {
            if (bytes[at] !== 0xff) return { message: `Asset ${asset.id} has a damaged JPEG segment.`, ok: false };
            const marker = bytes[at + 1] as number;
            if (marker === 0xff) {
                at++;
                continue;
            }
            const length = ((bytes[at + 2] as number) << 8) | (bytes[at + 3] as number);
            if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
                const height = ((bytes[at + 5] as number) << 8) | (bytes[at + 6] as number);
                const width = ((bytes[at + 7] as number) << 8) | (bytes[at + 8] as number);
                const components = bytes[at + 9] as number;
                if (components !== 1 && components !== 3) return { message: `Asset ${asset.id} has ${components} JPEG components; only gray and YCbCr are supported.`, ok: false };
                if (!width || !height) return { message: `Asset ${asset.id} has no size.`, ok: false };
                return { image: { bytes, components, format: 'jpeg', height, width }, ok: true };
            }
            at += 2 + length;
        }
        return { message: `Asset ${asset.id} has no JPEG frame header.`, ok: false };
    }
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (bytes.length < 33 || signature.some((value, i) => bytes[i] !== value)) return { message: `Asset ${asset.id} is not a PNG file.`, ok: false };
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const width = view.getUint32(16);
    const height = view.getUint32(20);
    const depth = bytes[24] as number;
    const colorType = bytes[25] as number;
    const interlace = bytes[28] as number;
    if (depth !== 8) return { message: `Asset ${asset.id} is a ${depth}-bit PNG; only 8-bit is supported.`, ok: false };
    if (colorType !== 0 && colorType !== 2) return { message: `Asset ${asset.id} has PNG color type ${colorType}; only grayscale and RGB without alpha or palette are supported.`, ok: false };
    if (interlace !== 0) return { message: `Asset ${asset.id} is an interlaced PNG.`, ok: false };
    if (!width || !height) return { message: `Asset ${asset.id} has no size.`, ok: false };
    const chunks: Uint8Array[] = [];
    let at = 8;
    let ended = false;
    while (at + 12 <= bytes.length) {
        const length = view.getUint32(at);
        const type = String.fromCharCode(bytes[at + 4]!, bytes[at + 5]!, bytes[at + 6]!, bytes[at + 7]!);
        if (at + 12 + length > bytes.length) break;
        if (type === 'IDAT') chunks.push(bytes.subarray(at + 8, at + 8 + length));
        if (type === 'tRNS') return { message: `Asset ${asset.id} has PNG transparency, which is not supported.`, ok: false };
        if (type === 'IEND') {
            ended = true;
            break;
        }
        at += 12 + length;
    }
    if (!ended || !chunks.length) return { message: `Asset ${asset.id} is an incomplete PNG file.`, ok: false };
    const data = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
    let offset = 0;
    for (const chunk of chunks) {
        data.set(chunk, offset);
        offset += chunk.length;
    }
    return { image: { bytes, components: colorType === 0 ? 1 : 3, data, format: 'png', height, width }, ok: true };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Node validation                                                                                                                      */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Validates one portable node for a format. Returns the diagnostic of the first violation, or null. */
export function validateNode(node: unknown, env: SceneEnvironment, path: string): GanttDiagnostic | null {
    const strict = env.format === 'pdf';
    const bad = (code: string, message: string): GanttDiagnostic => diagnostic(code, message, { category: 'format', path });
    if (typeof node !== 'object' || node === null) return bad('export-node-invalid', 'A portable node is an object.');
    const item = node as Record<string, unknown>;
    const colorOk = (value: unknown): boolean => (strict ? parseColor(value) !== null : looseColor(value) !== null);
    const colorMessage = strict ? 'The PDF profile accepts opaque #RGB, #RRGGBB and basic named colors.' : 'Colors are hex, named or numeric rgb() values.';
    switch (item['kind']) {
        case 'rect':
            if (![item['x'], item['y'], item['width'], item['height']].every(finite)) return bad('export-geometry-invalid', 'Rectangle geometry is finite numbers.');
            if ((item['width'] as number) < 0 || (item['height'] as number) < 0) return bad('export-geometry-invalid', 'Rectangle sizes are nonnegative.');
            if (!colorOk(item['fill'])) return bad('export-color-unsupported', `Unsupported rectangle fill. ${colorMessage}`);
            return null;
        case 'text': {
            if (![item['x'], item['y'], item['fontSize']].every(finite) || (item['fontSize'] as number) <= 0) return bad('export-geometry-invalid', 'Text position and a positive font size are finite numbers.');
            if (typeof item['text'] !== 'string') return bad('export-node-invalid', 'Text nodes carry a string.');
            if (!colorOk(item['color'])) return bad('export-color-unsupported', `Unsupported text color. ${colorMessage}`);
            const font = env.fonts.get(String(item['fontId']));
            if (!font) return bad('export-font-unknown', `Font "${String(item['fontId'])}" is not among the supplied fonts.`);
            const text = item['text'] as string;
            if (strict) {
                const unsupported = firstUnsupported(text);
                if (unsupported) return bad('export-script-unsupported', `Character U+${unsupported.char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')} is outside the PDF script profile (${unsupported.reason}).`);
            }
            const missing = missingGlyph(font, text);
            if (missing !== null) return bad('export-glyph-missing', `Font "${font.id}" has no glyph for "${missing}".`);
            return null;
        }
        case 'path': {
            if (typeof item['d'] !== 'string') return bad('export-node-invalid', 'Path nodes carry a d string.');
            if (!finite(item['strokeWidth']) || (item['strokeWidth'] as number) < 0) return bad('export-geometry-invalid', 'The stroke width is a nonnegative number.');
            if (!colorOk(item['stroke'])) return bad('export-color-unsupported', `Unsupported stroke color. ${colorMessage}`);
            const parsed = parsePath(item['d'] as string);
            return parsed.ok === false ? bad('export-path-unsupported', parsed.message) : null;
        }
        case 'image': {
            if (![item['x'], item['y'], item['width'], item['height']].every(finite) || (item['width'] as number) < 0 || (item['height'] as number) < 0) return bad('export-geometry-invalid', 'Image geometry is finite and nonnegative.');
            const asset = env.assets.get(String(item['assetId']));
            if (!asset) return bad('export-asset-unknown', `Asset "${String(item['assetId'])}" is not among the supplied assets.`);
            const info = inspectImage(asset);
            return info.ok === false ? bad('export-image-unsupported', info.message) : null;
        }
        default:
            return bad('export-node-invalid', `Unknown portable node kind "${String(item['kind'])}".`);
    }
}

/** Whether a text needs right-to-left handling. */
export const hasRtl = (text: string): boolean =>
    [...text].some((char) => {
        const kind = classify(char.codePointAt(0) as number);
        return kind === 'arabic' || kind === 'hebrew';
    });
