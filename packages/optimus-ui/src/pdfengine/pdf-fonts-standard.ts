/**
 * The 14 standard PDF fonts: their metrics, the encodings that name their glyphs, and the maps between
 * glyph names and Unicode that measuring and writing text need.
 *
 * Widths are in glyph units, 1/1000 of the font size. The data is in `pdf-fonts-standard-data`.
 */
import { FONT_METRICS, GLYPH_UNICODES, LATIN_NAMES, LATIN_WIDTHS, SYMBOL_GLYPHS, WIN_ANSI_NAMES, ZAPF_GLYPHS } from './pdf-fonts-standard-data';

/**
 * The names of the 14 standard fonts.
 *
 * @group Types
 */
export type StandardFontName =
    | 'Helvetica'
    | 'Helvetica-Bold'
    | 'Helvetica-Oblique'
    | 'Helvetica-BoldOblique'
    | 'Times-Roman'
    | 'Times-Bold'
    | 'Times-Italic'
    | 'Times-BoldItalic'
    | 'Courier'
    | 'Courier-Bold'
    | 'Courier-Oblique'
    | 'Courier-BoldOblique'
    | 'Symbol'
    | 'ZapfDingbats';

/**
 * The encodings a standard font is addressed in. `Builtin` is the encoding the font has of its own:
 * StandardEncoding for the Latin fonts, the font's own for Symbol and ZapfDingbats.
 *
 * @group Types
 */
export type StandardEncodingName = 'WinAnsi' | 'Standard' | 'Builtin';

/**
 * What is known about a standard font.
 *
 * @group Interface
 */
export interface StandardFontMetrics {
    name: StandardFontName;
    /**
     * Width of the glyph a code shows in the font's built-in encoding, in glyph units. 0 when the code has no glyph.
     */
    widths: (code: number) => number;
    /**
     * Width of a glyph by name, or undefined when the font has no such glyph.
     */
    widthOfGlyph: (glyph: string) => number | undefined;
    /**
     * Width of the glyph that shows a Unicode character, or undefined when the font cannot show it.
     */
    widthOfChar: (char: string) => number | undefined;
    /**
     * The width of a text at a size, in points. Characters the font cannot show count as a question mark.
     */
    widthOfText: (text: string, size: number) => number;
    ascent: number;
    descent: number;
    capHeight: number;
    xHeight: number;
    bbox: [number, number, number, number];
    italicAngle: number;
    stemV: number;
    isFixedPitch: boolean;
    isSymbolic: boolean;
    isSerif: boolean;
    isBold: boolean;
    isItalic: boolean;
    /**
     * PDF font descriptor flags.
     */
    flags: number;
}

const NAMES: readonly StandardFontName[] = [
    'Courier',
    'Courier-Bold',
    'Courier-Oblique',
    'Courier-BoldOblique',
    'Helvetica',
    'Helvetica-Bold',
    'Helvetica-Oblique',
    'Helvetica-BoldOblique',
    'Times-Roman',
    'Times-Bold',
    'Times-Italic',
    'Times-BoldItalic',
    'Symbol',
    'ZapfDingbats'
];

const ALIASES: Record<string, StandardFontName> = {
    arial: 'Helvetica',
    arialmt: 'Helvetica',
    helv: 'Helvetica',
    helvetica: 'Helvetica',
    times: 'Times-Roman',
    timesroman: 'Times-Roman',
    timesnewroman: 'Times-Roman',
    timesnewromanps: 'Times-Roman',
    timesnewromanpsmt: 'Times-Roman',
    tiro: 'Times-Roman',
    courier: 'Courier',
    couriernew: 'Courier',
    couriernewps: 'Courier',
    couriernewpsmt: 'Courier',
    cour: 'Courier',
    symbol: 'Symbol',
    symbolmt: 'Symbol',
    zapfdingbats: 'ZapfDingbats',
    zadb: 'ZapfDingbats'
};

/**
 * The standard font a `/BaseFont` name stands for: the 14 names, their usual aliases (Arial, TimesNewRoman, CourierNew),
 * with a subset prefix and style suffixes understood. Null when the name is not one of them.
 *
 * @group Method
 */
export function resolveStandardFontName(baseFont: string): StandardFontName | null {
    const exact = NAMES.find((n) => n === baseFont);

    if (exact) return exact;

    let name = baseFont.replace(/^[A-Z]{6}\+/, '').replace(/\s+/g, '');
    const bold = /bold|black|heavy/i.test(name.replace(/^[^,-]*/, ''));
    const italic = /italic|oblique/i.test(name.replace(/^[^,-]*/, ''));

    name = name
        .replace(/[,-].*$/, '')
        .replace(/(MT|PS)$/i, '')
        .toLowerCase();

    const family = ALIASES[name] ?? ALIASES[name + 'mt'] ?? ALIASES[name + 'ps'];

    if (!family) return null;
    if (family === 'Symbol' || family === 'ZapfDingbats') return family;

    if (family === 'Helvetica') return bold ? (italic ? 'Helvetica-BoldOblique' : 'Helvetica-Bold') : italic ? 'Helvetica-Oblique' : 'Helvetica';
    if (family === 'Courier') return bold ? (italic ? 'Courier-BoldOblique' : 'Courier-Bold') : italic ? 'Courier-Oblique' : 'Courier';

    return bold ? (italic ? 'Times-BoldItalic' : 'Times-Bold') : italic ? 'Times-Italic' : 'Times-Roman';
}

// -------------------------------------------------------------------------------------------------
// Encodings and glyph names
// -------------------------------------------------------------------------------------------------

let glyphToUnicode: Map<string, number> | undefined;
let unicodeToGlyph: Map<number, string> | undefined;

function glyphMaps(): { toUnicode: Map<string, number>; toGlyph: Map<number, string> } {
    if (!glyphToUnicode || !unicodeToGlyph) {
        glyphToUnicode = new Map();
        unicodeToGlyph = new Map();

        for (const entry of GLYPH_UNICODES.split(' ')) {
            const colon = entry.indexOf(':');
            const name = entry.slice(0, colon);
            const cp = parseInt(entry.slice(colon + 1), 16);

            glyphToUnicode.set(name, cp);

            if (!unicodeToGlyph.has(cp)) unicodeToGlyph.set(cp, name);
        }
    }

    return { toUnicode: glyphToUnicode, toGlyph: unicodeToGlyph };
}

/**
 * The Unicode code point a glyph name stands for: the names of the standard fonts, `uniXXXX`, `uXXXX` and
 * the single letters. Undefined when the name is not known.
 *
 * @group Method
 */
export function glyphNameToUnicode(name: string): number | undefined {
    const known = glyphMaps().toUnicode.get(name);

    if (known !== undefined) return known;

    let m = /^uni([0-9A-Fa-f]{4})/.exec(name);

    if (m) return parseInt(m[1], 16);

    m = /^u([0-9A-Fa-f]{4,6})$/.exec(name);

    if (m) return parseInt(m[1], 16);

    return undefined;
}

/**
 * The name of the glyph that shows a Unicode character in the standard fonts. Undefined when there is none.
 *
 * @group Method
 */
export function unicodeToGlyphName(codePoint: number): string | undefined {
    return glyphMaps().toGlyph.get(codePoint);
}

function buildWinAnsi(): string[] {
    const table: string[] = new Array(256).fill('');
    const names = WIN_ANSI_NAMES.split(' ');

    names.forEach((name, i) => {
        if (name !== '.') table[32 + i] = name;
    });

    // The codes WinAnsiEncoding leaves undefined show a bullet.
    for (const code of [127, 129, 141, 143, 144, 157]) table[code] = 'bullet';

    return table;
}

function buildStandard(): string[] {
    const table: string[] = new Array(256).fill('');
    const ascii = WIN_ANSI_NAMES.split(' ');

    for (let code = 32; code < 127; code++) table[code] = ascii[code - 32];

    table[39] = 'quoteright';
    table[96] = 'quoteleft';

    const high =
        '161 exclamdown 162 cent 163 sterling 164 fraction 165 yen 166 florin 167 section 168 currency 169 quotesingle 170 quotedblleft 171 guillemotleft 172 guilsinglleft 173 guilsinglright 174 fi 175 fl 177 endash 178 dagger 179 daggerdbl 180 periodcentered 182 paragraph 183 bullet 184 quotesinglbase 185 quotedblbase 186 quotedblright 187 guillemotright 188 ellipsis 189 perthousand 191 questiondown 193 grave 194 acute 195 circumflex 196 tilde 197 macron 198 breve 199 dotaccent 200 dieresis 202 ring 203 cedilla 205 hungarumlaut 206 ogonek 207 caron 208 emdash 225 AE 227 ordfeminine 232 Lslash 233 Oslash 234 OE 235 ordmasculine 241 ae 245 dotlessi 248 lslash 249 oslash 250 oe 251 germandbls'.split(
            ' '
        );

    for (let i = 0; i < high.length; i += 2) table[+high[i]] = high[i + 1];

    return table;
}

let winAnsiNames: string[] | undefined;
let standardNames: string[] | undefined;

/**
 * The glyph name of each code (0-255) of WinAnsiEncoding; empty where the code has none.
 *
 * @group Method
 */
export function winAnsiGlyphNames(): readonly string[] {
    return (winAnsiNames ??= buildWinAnsi());
}

/**
 * The glyph name of each code (0-255) of StandardEncoding; empty where the code has none.
 *
 * @group Method
 */
export function standardGlyphNames(): readonly string[] {
    return (standardNames ??= buildStandard());
}

let unicodeToWin: Map<number, number> | undefined;

/**
 * The WinAnsi code of a Unicode character, or -1 when WinAnsi has none.
 *
 * @group Method
 */
export function unicodeToWinAnsi(codePoint: number): number {
    if (!unicodeToWin) {
        unicodeToWin = new Map();

        const names = winAnsiGlyphNames();

        for (let code = 32; code < 256; code++) {
            if (code === 127 || code === 129 || code === 141 || code === 143 || code === 144 || code === 157) continue;

            const cp = code === 160 ? 0xa0 : code === 173 ? 0xad : glyphNameToUnicode(names[code]);

            if (cp !== undefined && !unicodeToWin.has(cp)) unicodeToWin.set(cp, code);
        }

        unicodeToWin.set(0x2022, 149);
    }

    return unicodeToWin.get(codePoint) ?? -1;
}

/**
 * The Unicode character of a WinAnsi code, or undefined for a code that shows nothing.
 *
 * @group Method
 */
export function winAnsiToUnicode(code: number): number | undefined {
    if (code === 160) return 0xa0;
    if (code === 173) return 0xad;

    const name = winAnsiGlyphNames()[code];

    return name ? glyphNameToUnicode(name) : undefined;
}

/**
 * Whether WinAnsi has every character of a text (a line break counts as one that is fine).
 *
 * @group Method
 */
export function canEncodeWinAnsi(text: string): boolean {
    for (const char of text) {
        const cp = char.codePointAt(0)!;

        if (cp === 10 || cp === 13) continue;
        if (unicodeToWinAnsi(cp) < 0) return false;
    }

    return true;
}

/**
 * A text as WinAnsi bytes. A character WinAnsi lacks is written as `fallback`; a line break is dropped.
 *
 * @group Method
 */
export function encodeWinAnsi(text: string, fallback = '?'): Uint8Array {
    const out: number[] = [];
    const missing = unicodeToWinAnsi(fallback.codePointAt(0)!);

    for (const char of text) {
        const cp = char.codePointAt(0)!;

        if (cp === 10 || cp === 13) continue;

        const code = unicodeToWinAnsi(cp);

        out.push(code >= 0 ? code : missing >= 0 ? missing : 63);
    }

    return Uint8Array.from(out);
}

// -------------------------------------------------------------------------------------------------
// Metrics
// -------------------------------------------------------------------------------------------------

interface Symbolic {
    byCode: Map<number, string>;
    widths: Map<string, number>;
}

const symbolic = new Map<string, Symbolic>();

function symbolicData(name: 'Symbol' | 'ZapfDingbats'): Symbolic {
    let data = symbolic.get(name);

    if (!data) {
        data = { byCode: new Map(), widths: new Map() };

        for (const entry of (name === 'Symbol' ? SYMBOL_GLYPHS : ZAPF_GLYPHS).split(',')) {
            const [code, glyph, width] = entry.split(' ');

            data.byCode.set(+code, glyph);
            data.widths.set(glyph, +width);
        }

        symbolic.set(name, data);
    }

    return data;
}

let latinIndex: Map<string, number> | undefined;

function latinIndexOf(glyph: string): number | undefined {
    if (!latinIndex) {
        latinIndex = new Map();
        LATIN_NAMES.split(' ').forEach((n, i) => latinIndex!.set(n, i));
    }

    return latinIndex.get(glyph);
}

const cache = new Map<StandardFontName, StandardFontMetrics>();

/**
 * The metrics of a standard font by name; any alias `resolveStandardFontName` knows is accepted. Null when the name is not a standard font.
 *
 * @group Method
 */
export function standardFontMetrics(name: string): StandardFontMetrics | null {
    const resolved = resolveStandardFontName(name);

    if (!resolved) return null;

    const hit = cache.get(resolved);

    if (hit) return hit;

    const info = FONT_METRICS[resolved];
    const courier = resolved.startsWith('Courier');
    const symbol = resolved === 'Symbol' || resolved === 'ZapfDingbats';
    const table = symbol || courier ? null : LATIN_WIDTHS[resolved.replace('-BoldOblique', '-Bold').replace('-Oblique', '')];
    const sym = symbol ? symbolicData(resolved) : null;
    const widthOfGlyph = (glyph: string): number | undefined => {
        if (sym) return sym.widths.get(glyph);

        const i = latinIndexOf(glyph);

        if (i === undefined) return undefined;

        return courier ? 600 : table![i];
    };
    const widthOfChar = (char: string): number | undefined => {
        const cp = char.codePointAt(0)!;

        if (sym) {
            for (const [code, glyph] of sym.byCode) if (glyphNameToUnicode(glyph) === cp || (cp === 32 && code === 32)) return sym.widths.get(glyph);

            return undefined;
        }

        const glyph = cp === 0xa0 ? 'space' : unicodeToGlyphName(cp);

        return glyph ? widthOfGlyph(glyph) : undefined;
    };
    const builtin = symbol ? null : standardGlyphNames();
    const metrics: StandardFontMetrics = {
        name: resolved,
        widths: (code) => {
            const glyph = sym ? sym.byCode.get(code) : builtin![code];

            return (glyph && widthOfGlyph(glyph)) || 0;
        },
        widthOfGlyph,
        widthOfChar,
        widthOfText: (text, size) => {
            let total = 0;

            for (const char of text) total += widthOfChar(char) ?? widthOfChar('?') ?? 0;

            return (total * size) / 1000;
        },
        ascent: info.ascent,
        descent: info.descent,
        capHeight: info.capHeight,
        xHeight: info.xHeight,
        bbox: info.bbox,
        italicAngle: info.italicAngle,
        stemV: info.stemV,
        isFixedPitch: courier,
        isSymbolic: symbol,
        isSerif: resolved.startsWith('Times'),
        isBold: /Bold/.test(resolved),
        isItalic: /Oblique|Italic/.test(resolved),
        flags: 0
    };

    // Bit 1 fixed pitch, 2 serif, 3 symbolic, 6 nonsymbolic, 7 italic, 19 force bold.
    metrics.flags = (courier ? 1 : 0) | (metrics.isSerif ? 2 : 0) | (symbol ? 4 : 32) | (metrics.isItalic ? 64 : 0) | (metrics.isBold ? 1 << 18 : 0);
    cache.set(resolved, metrics);

    return metrics;
}

/**
 * The width of a glyph of a standard font in an encoding: the one to use for a code of a font dictionary that names one.
 *
 * @group Method
 */
export function standardCodeWidth(metrics: StandardFontMetrics, code: number, encoding: StandardEncodingName = 'Builtin'): number {
    if (encoding === 'Builtin' || metrics.isSymbolic) return metrics.widths(code);

    const glyph = (encoding === 'WinAnsi' ? winAnsiGlyphNames() : standardGlyphNames())[code];

    return (glyph && metrics.widthOfGlyph(glyph)) || 0;
}
