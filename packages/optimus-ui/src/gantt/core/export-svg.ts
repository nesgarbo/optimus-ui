/**
 * The SVG backend: every page of the scene in one vertical strip, fonts embedded as base64 `@font-face`, images as data URLs, clips as
 * `clipPath`. The same pages feed the raster and the print backends. No script, no external reference, no `foreignObject`.
 */
import { xmlEscape } from './io-util';
import { cssColor, inspectImage, looseColor, parseColor, type Layer, type PageScene, type SceneEnvironment } from './export-scene';
import { paragraphRtl, textWidth, type FontInfo } from './export-font';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function base64(bytes: Uint8Array): string {
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
        const a = bytes[i] as number;
        const b = bytes[i + 1];
        const c = bytes[i + 2];
        out += ALPHABET[a >> 2]! + ALPHABET[((a & 3) << 4) | ((b ?? 0) >> 4)]!;
        out += b === undefined ? '=' : ALPHABET[((b & 15) << 2) | ((c ?? 0) >> 6)]!;
        out += c === undefined ? '=' : ALPHABET[c & 63]!;
    }
    return out;
}

const round = (value: number): string => String(Math.round(value * 1000) / 1000);
const familyOf = (font: FontInfo): string => `gantt-${font.id.replace(/[^A-Za-z0-9_-]+/g, '_')}`;
const colorOf = (value: string): string => {
    const strict = parseColor(value);
    return strict ? cssColor(strict) : (looseColor(value) ?? '#000000');
};

/** The fonts that the pages draw with, in first-use order. */
export function usedFonts(pages: readonly PageScene[], env: SceneEnvironment): FontInfo[] {
    const used = new Map<string, FontInfo>();
    for (const page of pages) for (const layer of page.layers) for (const node of layer.nodes) if (node.kind === 'text' && !used.has(node.fontId)) used.set(node.fontId, env.fonts.get(node.fontId) as FontInfo);
    return [...used.values()];
}

/** `@font-face` rules for the used fonts. */
export function fontFaceCss(fonts: readonly FontInfo[]): string {
    return fonts.map((font) => `@font-face{font-family:"${familyOf(font)}";font-style:${font.italic ? 'italic' : 'normal'};font-weight:${font.weight};src:url(data:font/ttf;base64,${base64(font.bytes)}) format("truetype")}`).join('');
}

interface Context {
    readonly env: SceneEnvironment;
    readonly images: Map<string, string>;
    clip: number;
}

function layerSvg(layer: Layer, page: PageScene, ctx: Context): string {
    const parts: string[] = [];
    let open = '';
    if (layer.clip) {
        const id = `clip-${page.index}-${ctx.clip++}`;
        parts.push(`<clipPath id="${id}"><rect x="${round(layer.clip.x)}" y="${round(layer.clip.y)}" width="${round(layer.clip.width)}" height="${round(layer.clip.height)}"/></clipPath>`);
        open = ` clip-path="url(#${id})"`;
    }
    const body: string[] = [];
    for (const node of layer.nodes) {
        switch (node.kind) {
            case 'rect':
                body.push(`<rect x="${round(node.x)}" y="${round(node.y)}" width="${round(node.width)}" height="${round(node.height)}" fill="${colorOf(node.fill)}"/>`);
                break;
            case 'text':
                {
                    const font = ctx.env.fonts.get(node.fontId) as FontInfo;
                    const rtl = paragraphRtl(node.text);
                    // Node x is always the left edge: a right-to-left paragraph anchors at its right end.
                    const x = rtl ? node.x + textWidth(font, node.text, node.fontSize, true) : node.x;
                    const direction = rtl ? ' direction="rtl" text-anchor="end"' : '';
                    body.push(
                        `<text x="${round(x)}" y="${round(node.y)}" font-family="${familyOf(font)}" font-size="${round(node.fontSize)}" fill="${colorOf(node.color)}"${direction} style="unicode-bidi:plaintext;white-space:pre">${xmlEscape(node.text)}</text>`
                    );
                }
                break;
            case 'path':
                body.push(`<path d="${xmlEscape(node.d)}" fill="none" stroke="${colorOf(node.stroke)}" stroke-width="${round(node.strokeWidth)}" stroke-linejoin="round"/>`);
                break;
            case 'image': {
                const asset = ctx.env.assets.get(node.assetId);
                const info = asset ? inspectImage(asset) : null;
                if (!asset || !info || !info.ok) break;
                let id = ctx.images.get(node.assetId);
                if (!id) {
                    id = `img-${ctx.images.size}`;
                    ctx.images.set(node.assetId, id);
                }
                body.push(`<use href="#${id}" transform="translate(${round(node.x)} ${round(node.y)}) scale(${round(node.width / info.image.width)} ${round(node.height / info.image.height)})"/>`);
                break;
            }
        }
    }
    parts.push(open ? `<g${open}>${body.join('')}</g>` : body.join(''));
    return parts.join('');
}

/** The content of one page: a background, the clipped layers and the page links. */
export function pageSvg(page: PageScene, ctx: Context): string {
    const parts: string[] = [];
    if (page.background) parts.push(`<rect x="0" y="0" width="${round(page.width)}" height="${round(page.height)}" fill="${colorOf(page.background)}"/>`);
    for (const layer of page.layers) parts.push(layerSvg(layer, page, ctx));
    for (const link of page.links) parts.push(`<a href="#page-${link.page}"><rect x="${round(link.box.x)}" y="${round(link.box.y)}" width="${round(link.box.width)}" height="${round(link.box.height)}" fill="none" pointer-events="all"/></a>`);
    return parts.join('');
}

function defsFor(ctx: Context): string {
    const parts: string[] = [];
    for (const [assetId, id] of ctx.images) {
        const asset = ctx.env.assets.get(assetId);
        const info = asset ? inspectImage(asset) : null;
        if (!asset || !info || !info.ok) continue;
        parts.push(`<image id="${id}" width="${info.image.width}" height="${info.image.height}" href="data:${asset.mediaType};base64,${base64(asset.bytes)}"/>`);
    }
    return parts.join('');
}

export interface SvgMeta {
    readonly description: string;
    readonly language: string;
    readonly title: string;
}

/** The whole report: pages stacked vertically in one SVG document. */
export function renderSvg(pages: readonly PageScene[], env: SceneEnvironment, meta: SvgMeta): string {
    const width = Math.max(...pages.map((page) => page.width));
    const height = pages.reduce((total, page) => total + page.height, 0);
    const ctx: Context = { clip: 0, env, images: new Map() };
    let y = 0;
    const groups = pages.map((page) => {
        const group = `<g id="page-${page.index}" data-page="${page.index}" data-kind="${page.kind}" transform="translate(0 ${round(y)})"><title>${xmlEscape(page.title)}</title>${pageSvg(page, ctx)}</g>`;
        y += page.height;
        return group;
    });
    const fonts = usedFonts(pages, env);
    const css = fontFaceCss(fonts);
    return (
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="0 0 ${round(width)} ${round(height)}" lang="${xmlEscape(meta.language)}">` +
        `<title>${xmlEscape(meta.title)}</title><desc>${xmlEscape(meta.description)}</desc>` +
        (css ? `<style>${css}</style>` : '') +
        `<defs>${defsFor(ctx)}</defs>` +
        groups.join('') +
        `</svg>\n`
    );
}

/** One page as its own SVG document (used by the print frame). Fonts are declared once by the caller. */
export function renderSvgPage(page: PageScene, env: SceneEnvironment, images: Map<string, string> = new Map()): string {
    const ctx: Context = { clip: 0, env, images };
    const content = pageSvg(page, ctx);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${round(page.width)}" height="${round(page.height)}" viewBox="0 0 ${round(page.width)} ${round(page.height)}"><title>${xmlEscape(page.title)}</title><defs>${defsFor(ctx)}</defs>${content}</svg>`;
}
