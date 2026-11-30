/**
 * A reader of Type 1 font programs (`FontFile`): it decrypts the private part and runs the Type 1 charstrings into outlines.
 */
import { translateOutline } from './pdf-cff';
import type { GlyphShape } from './pdf-cff';
import { baseEncoding } from './pdf-glyphlist';

function decrypt(data: Uint8Array, key: number, skip: number): Uint8Array {
    const out = new Uint8Array(Math.max(data.length - skip, 0));
    let r = key;

    for (let i = 0; i < data.length; i++) {
        const c = data[i];

        if (i >= skip) out[i - skip] = c ^ (r >> 8);

        r = ((c + r) * 52845 + 22719) & 0xffff;
    }

    return out;
}

function latin1(data: Uint8Array): string {
    let s = '';

    for (let i = 0; i < data.length; i += 8192) s += String.fromCharCode(...data.subarray(i, i + 8192));

    return s;
}

function stripPfb(data: Uint8Array): Uint8Array {
    if (data[0] !== 0x80) return data;

    const parts: Uint8Array[] = [];

    for (let p = 0; p + 6 <= data.length && data[p] === 0x80 && data[p + 1] !== 3;) {
        const length = data[p + 2] | (data[p + 3] << 8) | (data[p + 4] << 16) | (data[p + 5] << 24);

        parts.push(data.subarray(p + 6, p + 6 + length));
        p += 6 + length;
    }

    const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
    let at = 0;

    for (const part of parts) {
        out.set(part, at);
        at += part.length;
    }

    return out;
}

/**
 * A parsed Type 1 font.
 *
 * @group Interface
 */
export class Type1Font {
    fontMatrix = [0.001, 0, 0, 0.001, 0, 0];
    /**
     * The glyph name of each code in the font's own encoding; empty for the ones it does not define.
     */
    encoding: string[] = new Array(256).fill('');
    private charStrings = new Map<string, Uint8Array>();
    private subrs: Uint8Array[] = [];
    private readonly cache = new Map<string, GlyphShape | null>();

    static parse(input: Uint8Array): Type1Font | null {
        try {
            const font = new Type1Font();

            return font.read(stripPfb(input)) ? font : null;
        } catch {
            return null;
        }
    }

    private read(data: Uint8Array): boolean {
        const text = latin1(data);
        const marker = text.indexOf('eexec');

        if (marker < 0) return false;

        const clear = text.slice(0, marker);
        const matrix = /\/FontMatrix\s*\[([^\]]+)\]/.exec(clear);

        if (matrix) {
            const values = matrix[1].trim().split(/\s+/).map(Number);

            if (values.length === 6 && values.every((v) => !Number.isNaN(v))) this.fontMatrix = values;
        }

        if (/\/Encoding\s+StandardEncoding/.test(clear)) {
            this.encoding = [...baseEncoding('StandardEncoding')];
        } else {
            const re = /dup\s+(\d+)\s*\/(\S+)\s+put/g;
            let m: RegExpExecArray | null;

            while ((m = re.exec(clear))) this.encoding[+m[1]] = m[2];
        }

        let start = marker + 5;

        while (start < data.length && (data[start] === 32 || data[start] === 10 || data[start] === 13 || data[start] === 9)) start++;

        let cipher = data.subarray(start);

        // The encrypted part is binary, or hexadecimal when its first four bytes all are hex digits.
        if (/^[0-9a-fA-F\s]{4}/.test(latin1(cipher.subarray(0, 4)))) {
            const hex = latin1(cipher).replace(/[^0-9a-fA-F]/g, '');
            const bytes = new Uint8Array(hex.length >> 1);

            for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);

            cipher = bytes;
        }

        const priv = decrypt(cipher, 55665, 4);
        const ptext = latin1(priv);
        const lenIV = /\/lenIV\s+(\d+)/.exec(ptext);
        const skip = lenIV ? +lenIV[1] : 4;
        const charsAt = ptext.indexOf('/CharStrings');
        const subrsAt = ptext.indexOf('/Subrs');
        const readBinary = (re: RegExp, from: number, to: number, add: (key: string, bytes: Uint8Array) => void): void => {
            re.lastIndex = from;

            let m: RegExpExecArray | null;

            while ((m = re.exec(ptext)) && m.index < to) {
                const length = +m[2];
                const at = re.lastIndex;

                add(m[1], decrypt(priv.subarray(at, at + length), 4330, skip));
                re.lastIndex = at + length;
            }
        };

        if (subrsAt >= 0) readBinary(/dup\s+(\d+)\s+(\d+)\s+(?:RD|-\|)\s/g, subrsAt, charsAt >= 0 ? charsAt : ptext.length, (key, bytes) => (this.subrs[+key] = bytes));

        if (charsAt < 0) return false;

        readBinary(/\/(\S+)\s+(\d+)\s+(?:RD|-\|)\s/g, charsAt + 12, ptext.length, (key, bytes) => this.charStrings.set(key, bytes));

        return this.charStrings.size > 0;
    }

    has(name: string): boolean {
        return this.charStrings.has(name);
    }

    glyph(name: string): GlyphShape | null {
        let shape = this.cache.get(name);

        if (shape === undefined) {
            const code = this.charStrings.get(name);

            try {
                shape = code ? this.run(code, 0) : null;
            } catch {
                shape = null;
            }

            this.cache.set(name, shape);
        }

        return shape;
    }

    private run(program: Uint8Array, depth: number): GlyphShape {
        const out: number[] = [];
        const stack: number[] = [];
        const postscript: number[] = [];
        let flexPoints: number[] | null = null;
        let x = 0;
        let y = 0;
        let sbx = 0;
        let width = 0;
        let open = false;
        let ended = false;
        let ops = 0;

        const moveTo = (dx: number, dy: number): void => {
            x += dx;
            y += dy;

            if (flexPoints) {
                flexPoints.push(x, y);

                return;
            }

            if (open) out.push(3);

            out.push(0, x, y);
            open = true;
        };
        const lineTo = (dx: number, dy: number): void => {
            if (!open) {
                out.push(0, x, y);
                open = true;
            }

            x += dx;
            y += dy;
            out.push(1, x, y);
        };
        const curveTo = (a: number, b: number, c: number, d: number, e: number, f: number): void => {
            if (!open) {
                out.push(0, x, y);
                open = true;
            }

            const x1 = x + a;
            const y1 = y + b;
            const x2 = x1 + c;
            const y2 = y1 + d;

            x = x2 + e;
            y = y2 + f;
            out.push(2, x1, y1, x2, y2, x, y);
        };
        const exec = (code: Uint8Array, level: number): void => {
            for (let p = 0; p < code.length && !ended;) {
                if (++ops > 100000) {
                    ended = true;

                    return;
                }

                const b = code[p++];

                if (b >= 32) {
                    if (b <= 246) stack.push(b - 139);
                    else if (b <= 250) stack.push((b - 247) * 256 + code[p++] + 108);
                    else if (b <= 254) stack.push(-(b - 251) * 256 - code[p++] - 108);
                    else {
                        stack.push((code[p] << 24) | (code[p + 1] << 16) | (code[p + 2] << 8) | code[p + 3]);
                        p += 4;
                    }

                    continue;
                }

                switch (b) {
                    case 13:
                        sbx = stack[0] ?? 0;
                        width = stack[1] ?? 0;
                        x = sbx;
                        y = 0;
                        stack.length = 0;
                        break;
                    case 21:
                        moveTo(stack[0] ?? 0, stack[1] ?? 0);
                        stack.length = 0;
                        break;
                    case 22:
                        moveTo(stack[0] ?? 0, 0);
                        stack.length = 0;
                        break;
                    case 4:
                        moveTo(0, stack[0] ?? 0);
                        stack.length = 0;
                        break;
                    case 5:
                        lineTo(stack[0] ?? 0, stack[1] ?? 0);
                        stack.length = 0;
                        break;
                    case 6:
                        lineTo(stack[0] ?? 0, 0);
                        stack.length = 0;
                        break;
                    case 7:
                        lineTo(0, stack[0] ?? 0);
                        stack.length = 0;
                        break;
                    case 8:
                        curveTo(stack[0], stack[1], stack[2], stack[3], stack[4], stack[5]);
                        stack.length = 0;
                        break;
                    case 30:
                        curveTo(0, stack[0], stack[1], stack[2], stack[3], 0);
                        stack.length = 0;
                        break;
                    case 31:
                        curveTo(stack[0], 0, stack[1], stack[2], 0, stack[3]);
                        stack.length = 0;
                        break;
                    case 9:
                        if (open) out.push(3);

                        open = false;
                        stack.length = 0;
                        break;
                    case 10: {
                        const sub = this.subrs[stack.pop() as number];

                        if (sub && level < 12) exec(sub, level + 1);

                        break;
                    }
                    case 11:
                        return;
                    case 14:
                        if (open) out.push(3);

                        open = false;
                        ended = true;

                        return;
                    case 12: {
                        const op = code[p++];

                        if (op === 12) {
                            const d = stack.pop() as number;

                            stack.push((stack.pop() as number) / (d || 1));
                        } else if (op === 7) {
                            sbx = stack[0] ?? 0;
                            width = stack[2] ?? 0;
                            x = sbx;
                            y = stack[1] ?? 0;
                            stack.length = 0;
                        } else if (op === 16) {
                            const id = stack.pop() as number;
                            const n = stack.pop() as number;
                            const args = stack.splice(Math.max(stack.length - n, 0), n);

                            if (id === 1) {
                                flexPoints = [];
                            } else if (id === 0 && flexPoints) {
                                const f = flexPoints;

                                flexPoints = null;

                                out.push(2, f[2], f[3], f[4], f[5], f[6], f[7], 2, f[8], f[9], f[10], f[11], f[12], f[13]);
                                postscript.push(args[2], args[1]);
                            } else if (id === 3) {
                                postscript.push(args[0] ?? 3);
                            } else {
                                postscript.push(...args.reverse());
                            }
                        } else if (op === 17) {
                            stack.push(postscript.pop() ?? 0);
                        } else if (op === 33) {
                            x = stack[0] ?? x;
                            y = stack[1] ?? y;
                            stack.length = 0;
                        } else if (op === 6 && depth < 2) {
                            const [asb, adx, ady, bchar, achar] = stack;
                            const names = baseEncoding('StandardEncoding');
                            const base = this.glyph(names[bchar]);
                            const accent = this.glyph(names[achar]);

                            if (base) out.push(...base.outline);
                            if (accent) out.push(...translateOutline(accent.outline, sbx + adx - asb, ady));

                            open = false;
                            ended = true;

                            return;
                        } else {
                            stack.length = 0;
                        }

                        break;
                    }
                    default:
                        stack.length = 0;
                }
            }
        };

        exec(program, 0);

        if (open) out.push(3);

        return { outline: out, width };
    }
}

/**
 * Parses a Type 1 font program (PFA, PFB or the bare form a PDF embeds). Null when it cannot be read.
 *
 * @group Method
 */
export function parseType1(data: Uint8Array): Type1Font | null {
    return Type1Font.parse(data);
}
