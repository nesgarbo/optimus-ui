/**
 * The tokenizer of the PDF engine: turns bytes into numbers, strings, names and keywords.
 *
 * It knows nothing about objects made of several tokens; `pdf-parser` builds those. It is tolerant by design: a file
 * that breaks the syntax a little still yields tokens.
 */
import { PdfName, PdfString, type PdfObject } from './pdf-objects';

/**
 * A bare word of a PDF file: an operator of a content stream, or `obj`, `endobj`, `stream`, `R`, and the
 * delimiters `[ ] << >> { }`. Interned, so it is compared with `===`.
 *
 * @group Interface
 */
export class PdfKeyword {
    private static readonly pool = new Map<string, PdfKeyword>();

    private constructor(readonly value: string) {}

    static of(value: string): PdfKeyword {
        let keyword = PdfKeyword.pool.get(value);

        if (!keyword) {
            keyword = new PdfKeyword(value);
            PdfKeyword.pool.set(value, keyword);
        }

        return keyword;
    }
}

/**
 * What a lexer gives back: a value, or a keyword.
 *
 * @group Types
 */
export type PdfToken = PdfObject | PdfKeyword;

/**
 * The token at the end of the input.
 *
 * @group Interface
 */
export const PDF_EOF = PdfKeyword.of('\u0000eof');

const WS = 1;
const DELIM = 2;
// 0 regular, 1 white space, 2 delimiter.
const CLASS = new Uint8Array(256);

for (const c of [0, 9, 10, 12, 13, 32]) CLASS[c] = WS;
for (const c of '()<>[]{}/%') CLASS[c.charCodeAt(0)] = DELIM;

export function isWhitespace(byte: number): boolean {
    return CLASS[byte] === WS;
}

export function isRegular(byte: number): boolean {
    return CLASS[byte] === 0;
}

function hexValue(byte: number): number {
    if (byte >= 48 && byte <= 57) return byte - 48;
    if (byte >= 65 && byte <= 70) return byte - 55;
    if (byte >= 97 && byte <= 102) return byte - 87;

    return -1;
}

const utf8 = new TextDecoder('utf-8', { fatal: true });

/**
 * Reads tokens from a byte array.
 *
 * @group Interface
 */
export class PdfLexer {
    pos: number;

    constructor(
        readonly bytes: Uint8Array,
        start = 0,
        readonly end = bytes.length
    ) {
        this.pos = start;
    }

    /**
     * Skips white space and comments.
     */
    skipSpace(): void {
        const { bytes, end } = this;
        let pos = this.pos;

        while (pos < end) {
            const c = bytes[pos];

            if (CLASS[c] === WS) pos++;
            else if (c === 0x25) {
                while (pos < end && bytes[pos] !== 10 && bytes[pos] !== 13) pos++;
            } else break;
        }

        this.pos = pos;
    }

    /**
     * The next token, or `PDF_EOF`.
     */
    next(): PdfToken {
        this.skipSpace();

        const { bytes, end } = this;

        if (this.pos >= end) return PDF_EOF;

        const c = bytes[this.pos];

        switch (c) {
            case 0x2f:
                this.pos++;

                return this.readName();
            case 0x28:
                this.pos++;

                return this.readString();
            case 0x3c:
                if (bytes[this.pos + 1] === 0x3c) {
                    this.pos += 2;

                    return PdfKeyword.of('<<');
                }

                this.pos++;

                return this.readHexString();
            case 0x3e:
                if (bytes[this.pos + 1] === 0x3e) {
                    this.pos += 2;

                    return PdfKeyword.of('>>');
                }

                this.pos++;

                return PdfKeyword.of('>');
            case 0x5b:
                this.pos++;

                return PdfKeyword.of('[');
            case 0x5d:
                this.pos++;

                return PdfKeyword.of(']');
            case 0x7b:
                this.pos++;

                return PdfKeyword.of('{');
            case 0x7d:
                this.pos++;

                return PdfKeyword.of('}');
            case 0x29:
                this.pos++;

                return PdfKeyword.of(')');
        }

        if ((c >= 48 && c <= 57) || c === 0x2b || c === 0x2d || c === 0x2e) {
            const number = this.readNumber();

            if (number !== undefined) return number;
        }

        return this.readWord();
    }

    /**
     * Reads a regular-character word: a keyword, `true`, `false` or `null`.
     */
    private readWord(): PdfToken {
        const { bytes, end } = this;
        const start = this.pos;
        let pos = start;

        while (pos < end && CLASS[bytes[pos]] === 0) pos++;

        // A byte that cannot start anything (a stray delimiter was handled above) is skipped as a word of its own.
        if (pos === start) pos++;

        this.pos = pos;

        let word = '';

        for (let i = start; i < pos; i++) word += String.fromCharCode(bytes[i]);

        if (word === 'true') return true;
        if (word === 'false') return false;
        if (word === 'null') return null;

        return PdfKeyword.of(word);
    }

    /**
     * Reads a number, or leaves the position where it was and returns undefined when the word is not one.
     */
    private readNumber(): number | undefined {
        const { bytes, end } = this;
        const start = this.pos;
        let pos = start;
        let sign = 1;

        // Several signs are read as one: `--5` is -5.
        while (pos < end && (bytes[pos] === 0x2b || bytes[pos] === 0x2d)) {
            if (bytes[pos] === 0x2d) sign = -1;

            pos++;
        }

        let integer = 0;
        let digits = 0;

        while (pos < end && bytes[pos] >= 48 && bytes[pos] <= 57) {
            integer = integer * 10 + (bytes[pos] - 48);
            pos++;
            digits++;
        }

        let value = integer;

        if (pos < end && bytes[pos] === 0x2e) {
            pos++;

            let scale = 0.1;

            while (pos < end && ((bytes[pos] >= 48 && bytes[pos] <= 57) || bytes[pos] === 0x2d)) {
                // A minus inside the fraction is junk some producers write; it is skipped.
                if (bytes[pos] !== 0x2d) {
                    value += (bytes[pos] - 48) * scale;
                    scale /= 10;
                    digits++;
                }

                pos++;
            }
        }

        if (!digits) {
            // `-` or `.` alone is junk that reads as zero when it stands apart.
            if (pos < end && CLASS[bytes[pos]] === 0) return undefined;

            this.pos = pos;

            return 0;
        }

        // A number runs into letters when it is something else, an operator such as `1.5Tj`'s kind; leave it a word.
        if (pos < end && CLASS[bytes[pos]] === 0) {
            // Extra dots, as in `1.2.3`: the rest is dropped.
            if (bytes[pos] === 0x2e) {
                while (pos < end && CLASS[bytes[pos]] === 0) pos++;
            } else return undefined;
        }

        this.pos = pos;

        return sign * value;
    }

    private readName(): PdfName {
        const { bytes, end } = this;
        const codes: number[] = [];
        let pos = this.pos;
        let high = false;

        while (pos < end && CLASS[bytes[pos]] === 0) {
            let c = bytes[pos];

            if (c === 0x23 && pos + 2 < end) {
                const a = hexValue(bytes[pos + 1]);
                const b = hexValue(bytes[pos + 2]);

                if (a >= 0 && b >= 0) {
                    c = (a << 4) | b;
                    pos += 2;
                }
            }

            if (c > 127) high = true;

            codes.push(c);
            pos++;
        }

        this.pos = pos;

        if (high) {
            try {
                return PdfName.of(utf8.decode(Uint8Array.from(codes)));
            } catch {
                // Not UTF-8: the bytes are Latin-1.
            }
        }

        let text = '';

        for (const c of codes) text += String.fromCharCode(c);

        return PdfName.of(text);
    }

    private readString(): PdfString {
        const { bytes, end } = this;
        const out: number[] = [];
        let depth = 1;
        let pos = this.pos;

        while (pos < end) {
            let c = bytes[pos++];

            if (c === 0x5c) {
                if (pos >= end) break;

                c = bytes[pos++];

                switch (c) {
                    case 0x6e:
                        out.push(10);
                        break;
                    case 0x72:
                        out.push(13);
                        break;
                    case 0x74:
                        out.push(9);
                        break;
                    case 0x62:
                        out.push(8);
                        break;
                    case 0x66:
                        out.push(12);
                        break;
                    case 13:
                        // A line break after a backslash continues the line.
                        if (bytes[pos] === 10) pos++;

                        break;
                    case 10:
                        break;
                    default:
                        if (c >= 48 && c <= 55) {
                            let code = c - 48;

                            for (let k = 0; k < 2 && pos < end && bytes[pos] >= 48 && bytes[pos] <= 55; k++) code = code * 8 + (bytes[pos++] - 48);

                            out.push(code & 0xff);
                        } else out.push(c);
                }

                continue;
            }

            if (c === 0x28) depth++;
            else if (c === 0x29 && --depth === 0) break;
            else if (c === 13) {
                // A raw line break in a string reads as a line feed.
                if (bytes[pos] === 10) pos++;

                c = 10;
            }

            out.push(c);
        }

        this.pos = pos;

        return new PdfString(Uint8Array.from(out));
    }

    private readHexString(): PdfString {
        const { bytes, end } = this;
        const out: number[] = [];
        let pos = this.pos;
        let high = -1;

        while (pos < end) {
            const c = bytes[pos++];

            if (c === 0x3e) break;

            const v = hexValue(c);

            if (v < 0) continue;

            if (high < 0) high = v;
            else {
                out.push((high << 4) | v);
                high = -1;
            }
        }

        // An odd digit is padded with 0.
        if (high >= 0) out.push(high << 4);

        this.pos = pos;

        return new PdfString(Uint8Array.from(out));
    }
}
