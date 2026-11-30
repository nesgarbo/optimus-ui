/**
 * PDF functions (types 0, 2, 3 and 4): the maps from some numbers to some numbers that colour spaces and
 * shadings use to turn a tint or a position into colour components.
 */
import { PdfDict, PdfName, PdfStream } from './pdf-objects';
import type { PdfObject, PdfReader } from './pdf-objects';

/**
 * A function ready to call: it takes the inputs and gives the outputs, clipped to the ranges the PDF function declares.
 *
 * @group Types
 */
export type PdfFunction = (input: ArrayLike<number>) => number[];

type Program = (number | string | Program)[];

function numbers(reader: PdfReader, value: PdfObject | undefined): number[] | null {
    const array = reader.resolve(value);

    if (!Array.isArray(array)) return null;

    const out: number[] = [];

    for (const item of array) {
        const n = reader.resolve(item);

        out.push(typeof n === 'number' ? n : 0);
    }

    return out;
}

function clamp(value: number, min: number, max: number): number {
    return value < min ? min : value > max ? max : value;
}

function interpolate(x: number, xMin: number, xMax: number, yMin: number, yMax: number): number {
    return xMax === xMin ? yMin : yMin + ((x - xMin) * (yMax - yMin)) / (xMax - xMin);
}

function clipOutput(out: number[], range: number[] | null): number[] {
    if (range) for (let i = 0; i < out.length && i * 2 + 1 < range.length; i++) out[i] = clamp(out[i], range[i * 2], range[i * 2 + 1]);

    return out;
}

function sampled(reader: PdfReader, dict: PdfDict, data: Uint8Array): PdfFunction | null {
    const domain = numbers(reader, dict.get('Domain'));
    const range = numbers(reader, dict.get('Range'));
    const size = numbers(reader, dict.get('Size'));
    const bits = reader.getNumber(dict, 'BitsPerSample');

    if (!domain || !range || !size || !bits) return null;

    const m = domain.length / 2;
    const n = range.length / 2;
    const encode = numbers(reader, dict.get('Encode')) ?? size.flatMap((s) => [0, s - 1]);
    const decode = numbers(reader, dict.get('Decode')) ?? range;
    const maxSample = Math.pow(2, bits) - 1;
    const count = size.reduce((a, b) => a * b, 1) * n;
    const samples = new Float64Array(count);
    let bitPos = 0;

    for (let i = 0; i < count; i++) {
        let value = 0;

        if (bits === 8) {
            value = data[i] ?? 0;
        } else if (bits === 16) {
            value = ((data[i * 2] ?? 0) << 8) | (data[i * 2 + 1] ?? 0);
        } else if (bits === 32) {
            value = ((data[i * 4] ?? 0) * 16777216 + ((data[i * 4 + 1] ?? 0) << 16) + ((data[i * 4 + 2] ?? 0) << 8) + (data[i * 4 + 3] ?? 0)) >>> 0;
        } else {
            for (let b = 0; b < bits; b++, bitPos++) value = (value << 1) | (((data[bitPos >> 3] ?? 0) >> (7 - (bitPos & 7))) & 1);
        }

        samples[i] = value;
    }

    const strides: number[] = [];
    let stride = n;

    for (let d = 0; d < m; d++) {
        strides.push(stride);
        stride *= size[d];
    }

    return (input) => {
        const lower: number[] = [];
        const frac: number[] = [];

        for (let d = 0; d < m; d++) {
            const x = clamp(input[d] ?? 0, domain[d * 2], domain[d * 2 + 1]);
            const e = clamp(interpolate(x, domain[d * 2], domain[d * 2 + 1], encode[d * 2], encode[d * 2 + 1]), 0, size[d] - 1);
            const i0 = Math.min(Math.floor(e), Math.max(size[d] - 2, 0));

            lower.push(i0);
            frac.push(size[d] > 1 ? e - i0 : 0);
        }

        const out: number[] = new Array(n).fill(0);

        for (let corner = 0; corner < 1 << m; corner++) {
            let weight = 1;
            let offset = 0;

            for (let d = 0; d < m; d++) {
                const upper = (corner >> d) & 1;

                weight *= upper ? frac[d] : 1 - frac[d];
                offset += Math.min(lower[d] + upper, size[d] - 1) * strides[d];
            }

            if (weight === 0) continue;

            for (let j = 0; j < n; j++) out[j] += weight * samples[offset + j];
        }

        for (let j = 0; j < n; j++) out[j] = interpolate(out[j], 0, maxSample, decode[j * 2], decode[j * 2 + 1]);

        return clipOutput(out, range);
    };
}

function exponential(reader: PdfReader, dict: PdfDict): PdfFunction | null {
    const domain = numbers(reader, dict.get('Domain')) ?? [0, 1];
    const range = numbers(reader, dict.get('Range'));
    const c0 = numbers(reader, dict.get('C0')) ?? [0];
    const c1 = numbers(reader, dict.get('C1')) ?? [1];
    const exponent = reader.getNumber(dict, 'N') ?? 1;
    const n = Math.min(c0.length, c1.length);

    return (input) => {
        const x = clamp(input[0] ?? 0, domain[0], domain[1]);
        const p = exponent === 1 ? x : Math.pow(x, exponent);
        const out: number[] = [];

        for (let i = 0; i < n; i++) out.push(c0[i] + p * (c1[i] - c0[i]));

        return clipOutput(out, range);
    };
}

function stitching(reader: PdfReader, dict: PdfDict, parts: PdfFunction[]): PdfFunction | null {
    const domain = numbers(reader, dict.get('Domain')) ?? [0, 1];
    const bounds = numbers(reader, dict.get('Bounds')) ?? [];
    const encode = numbers(reader, dict.get('Encode')) ?? parts.flatMap(() => [0, 1]);
    const range = numbers(reader, dict.get('Range'));

    if (!parts.length) return null;

    return (input) => {
        const x = clamp(input[0] ?? 0, domain[0], domain[1]);
        let k = 0;

        while (k < bounds.length && k < parts.length - 1 && x >= bounds[k]) k++;

        const low = k === 0 ? domain[0] : bounds[k - 1];
        const high = k >= bounds.length ? domain[1] : bounds[k];
        const mapped = interpolate(x, low, high, encode[k * 2] ?? 0, encode[k * 2 + 1] ?? 1);

        return clipOutput(parts[k]([mapped]), range);
    };
}

function compileCalculator(text: string): Program | null {
    const tokens = text.match(/[{}]|[^\s{}]+/g);

    if (!tokens) return null;

    let pos = 0;

    const block = (): Program | null => {
        if (tokens[pos++] !== '{') return null;

        const out: Program = [];

        while (pos < tokens.length && tokens[pos] !== '}') {
            const token = tokens[pos];

            if (token === '{') {
                const inner = block();

                if (!inner) return null;

                out.push(inner);
            } else {
                pos++;

                const n = Number(token);

                out.push(Number.isNaN(n) ? token : n);
            }
        }

        pos++;

        return out;
    };

    return block();
}

function runCalculator(program: Program, stack: number[], depth = 0): void {
    if (depth > 32) return;

    for (let i = 0; i < program.length; i++) {
        const item = program[i];

        if (typeof item === 'number') {
            stack.push(item);
            continue;
        }

        if (typeof item !== 'string') {
            // A block only means something in front of `if` or `ifelse`.
            const next = program[i + 1];

            if (next === 'if') {
                if (stack.pop()) runCalculator(item, stack, depth + 1);

                i++;
            } else if (Array.isArray(program[i + 1]) && program[i + 2] === 'ifelse') {
                if (stack.pop()) runCalculator(item, stack, depth + 1);
                else runCalculator(program[i + 1] as Program, stack, depth + 1);

                i += 2;
            }

            continue;
        }

        let a: number;
        let b: number;

        switch (item) {
            case 'abs':
                stack.push(Math.abs(stack.pop() ?? 0));
                break;
            case 'add':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a + b);
                break;
            case 'sub':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a - b);
                break;
            case 'mul':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a * b);
                break;
            case 'div':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(b === 0 ? 0 : a / b);
                break;
            case 'idiv':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(b === 0 ? 0 : Math.trunc(a / b));
                break;
            case 'mod':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(b === 0 ? 0 : a % b);
                break;
            case 'neg':
                stack.push(-(stack.pop() ?? 0));
                break;
            case 'atan': {
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;

                const deg = (Math.atan2(a, b) * 180) / Math.PI;

                stack.push(deg < 0 ? deg + 360 : deg);
                break;
            }
            case 'ceiling':
                stack.push(Math.ceil(stack.pop() ?? 0));
                break;
            case 'floor':
                stack.push(Math.floor(stack.pop() ?? 0));
                break;
            case 'round':
                stack.push(Math.round(stack.pop() ?? 0));
                break;
            case 'truncate':
            case 'cvi':
                stack.push(Math.trunc(stack.pop() ?? 0));
                break;
            case 'cvr':
                break;
            case 'cos':
                stack.push(Math.cos(((stack.pop() ?? 0) * Math.PI) / 180));
                break;
            case 'sin':
                stack.push(Math.sin(((stack.pop() ?? 0) * Math.PI) / 180));
                break;
            case 'exp':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(Math.pow(a, b));
                break;
            case 'ln':
                stack.push(Math.log(stack.pop() ?? 0));
                break;
            case 'log':
                stack.push(Math.log10(stack.pop() ?? 0));
                break;
            case 'sqrt':
                stack.push(Math.sqrt(stack.pop() ?? 0));
                break;
            case 'and':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a & b);
                break;
            case 'or':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a | b);
                break;
            case 'xor':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a ^ b);
                break;
            case 'not': {
                a = stack.pop() ?? 0;
                // A boolean is 0 or 1 here, and `not` of an integer is its complement.
                stack.push(a === 0 ? 1 : a === 1 ? 0 : ~a);
                break;
            }
            case 'bitshift':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(b >= 0 ? a << b : a >> -b);
                break;
            case 'eq':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a === b ? 1 : 0);
                break;
            case 'ne':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a !== b ? 1 : 0);
                break;
            case 'gt':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a > b ? 1 : 0);
                break;
            case 'ge':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a >= b ? 1 : 0);
                break;
            case 'lt':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a < b ? 1 : 0);
                break;
            case 'le':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(a <= b ? 1 : 0);
                break;
            case 'true':
                stack.push(1);
                break;
            case 'false':
                stack.push(0);
                break;
            case 'pop':
                stack.pop();
                break;
            case 'dup':
                stack.push(stack[stack.length - 1] ?? 0);
                break;
            case 'exch':
                b = stack.pop() ?? 0;
                a = stack.pop() ?? 0;
                stack.push(b, a);
                break;
            case 'copy': {
                const count = stack.pop() ?? 0;

                if (count > 0 && count <= stack.length) stack.push(...stack.slice(stack.length - count));

                break;
            }
            case 'index': {
                const k = stack.pop() ?? 0;

                stack.push(stack[stack.length - 1 - k] ?? 0);
                break;
            }
            case 'roll': {
                let j = stack.pop() ?? 0;
                const count = stack.pop() ?? 0;

                if (count > 0 && count <= stack.length) {
                    const part = stack.splice(stack.length - count, count);

                    j = ((j % count) + count) % count;
                    stack.push(...part.slice(count - j), ...part.slice(0, count - j));
                }

                break;
            }
            default:
                break;
        }
    }
}

function calculator(reader: PdfReader, dict: PdfDict, data: Uint8Array): PdfFunction | null {
    const domain = numbers(reader, dict.get('Domain')) ?? [];
    const range = numbers(reader, dict.get('Range')) ?? [];
    let text = '';

    for (let i = 0; i < data.length; i++) text += String.fromCharCode(data[i]);

    const program = compileCalculator(text);

    if (!program || !range.length) return null;

    const m = domain.length / 2;
    const n = range.length / 2;

    return (input) => {
        const stack: number[] = [];

        for (let i = 0; i < m; i++) stack.push(clamp(input[i] ?? 0, domain[i * 2], domain[i * 2 + 1]));

        runCalculator(program, stack);

        const out = stack.slice(Math.max(stack.length - n, 0));

        while (out.length < n) out.unshift(0);

        return clipOutput(out, range);
    };
}

/**
 * Builds a callable function from a function object (a dictionary, or a stream for types 0 and 4). Null when the
 * object is not a function the renderer can evaluate.
 *
 * @group Method
 */
export async function loadFunction(reader: PdfReader, object: PdfObject | undefined, depth = 0): Promise<PdfFunction | null> {
    const resolved = reader.resolve(object);

    if (depth > 8) return null;

    if (resolved instanceof PdfName && resolved.value === 'Identity') return (input) => Array.from(input);

    const dict = resolved instanceof PdfStream ? resolved.dict : resolved instanceof PdfDict ? resolved : null;

    if (!dict) return null;

    try {
        switch (reader.getNumber(dict, 'FunctionType')) {
            case 0: {
                if (!(resolved instanceof PdfStream)) return null;

                return sampled(reader, dict, (await reader.decodeStream(resolved)).data);
            }
            case 2:
                return exponential(reader, dict);
            case 3: {
                const list = reader.getArray(dict, 'Functions') ?? [];
                const parts: PdfFunction[] = [];

                for (const item of list) {
                    const part = await loadFunction(reader, item, depth + 1);

                    if (!part) return null;

                    parts.push(part);
                }

                return stitching(reader, dict, parts);
            }
            case 4: {
                if (!(resolved instanceof PdfStream)) return null;

                return calculator(reader, dict, (await reader.decodeStream(resolved)).data);
            }
            default:
                return null;
        }
    } catch {
        return null;
    }
}

/**
 * A `/Function` entry that is either one function with several outputs or an array of functions with one each; both give
 * one callable that returns all the outputs.
 *
 * @group Method
 */
export async function loadFunctions(reader: PdfReader, object: PdfObject | undefined): Promise<PdfFunction | null> {
    const resolved = reader.resolve(object);

    if (!Array.isArray(resolved)) return loadFunction(reader, resolved);

    const parts: PdfFunction[] = [];

    for (const item of resolved) {
        const part = await loadFunction(reader, item);

        if (!part) return null;

        parts.push(part);
    }

    return (input) => parts.map((part) => part(input)[0] ?? 0);
}
