/**
 * PDF colour spaces, reduced to what a screen needs: every space converts its components to sRGB.
 *
 * There is no colour management: ICC profiles are replaced by the device space of the same number of components,
 * and the CIE-based spaces by close approximations.
 */
import { loadFunction } from './pdf-functions';
import type { PdfFunction } from './pdf-functions';
import { PdfDict, PdfName, PdfStream, PdfString } from './pdf-objects';
import type { PdfObject, PdfReader } from './pdf-objects';

/**
 * A colour as red, green and blue between 0 and 255.
 *
 * @group Types
 */
export type Rgb = [number, number, number];

/**
 * A colour space the renderer can convert from.
 *
 * @group Interface
 */
export interface PdfColorSpace {
    readonly kind: 'DeviceGray' | 'DeviceRGB' | 'DeviceCMYK' | 'CalGray' | 'CalRGB' | 'Lab' | 'ICCBased' | 'Indexed' | 'Separation' | 'DeviceN' | 'Pattern';
    /**
     * Number of components of a colour.
     */
    readonly n: number;
    /**
     * The colour a space starts with after `cs`.
     */
    readonly initial: number[];
    /**
     * The underlying space of an Indexed, Pattern, Separation or DeviceN space.
     */
    readonly base?: PdfColorSpace;
    /**
     * Converts the components of a colour, each in the range of the space (0-1 for the device spaces), to sRGB.
     */
    toRgb(components: ArrayLike<number>): Rgb;
    /**
     * The `/Decode` array an image gets when it has none.
     */
    defaultDecode(bitsPerComponent: number): number[];
    /**
     * A space that paints nothing (a Separation named None).
     */
    readonly paintsNothing?: boolean;
}

function byte(value: number): number {
    const v = Math.round(value);

    return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * The polynomial approximation of the CMYK to RGB conversion of a press, as a function of the four inks in 0-1.
 *
 * @group Method
 */
export function cmykToRgb(c: number, m: number, y: number, k: number): Rgb {
    c = c < 0 ? 0 : c > 1 ? 1 : c;
    m = m < 0 ? 0 : m > 1 ? 1 : m;
    y = y < 0 ? 0 : y > 1 ? 1 : y;
    k = k < 0 ? 0 : k > 1 ? 1 : k;

    const r =
        255 +
        c * (-4.387332384609988 * c + 54.48615194189176 * m + 18.82290502165302 * y + 212.25662451639585 * k - 285.2331026137004) +
        m * (1.7149763477362134 * m - 5.6096736904047315 * y - 17.873870861415444 * k - 5.497006427196366) +
        y * (-2.5217340131683033 * y - 21.248923337353073 * k + 17.5119270841813) +
        k * (-21.86122147463605 * k - 189.48180835922747);
    const g =
        255 +
        c * (8.841041422036149 * c + 60.118027045597366 * m + 6.871425592049007 * y + 31.159100130055922 * k - 79.2970844816548) +
        m * (-15.310361306967817 * m + 17.575251261109482 * y + 131.35250912493976 * k - 190.9453302588951) +
        y * (4.444339102852739 * y + 9.8632861493405 * k - 24.86741582555878) +
        k * (-20.737325471181034 * k - 187.80453709719578);
    const b =
        255 +
        c * (0.8842522430003296 * c + 8.078677503112928 * m + 30.89978309703729 * y - 0.23883238689178934 * k - 14.183576799673286) +
        m * (10.49593273432072 * m + 63.02378494754052 * y + 50.606957656360734 * k - 112.23884253719248) +
        y * (0.03296041114873217 * y + 115.60384449646641 * k - 193.58209356861505) +
        k * (-22.33816807309886 * k - 180.12613974708367);

    return [byte(r), byte(g), byte(b)];
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const gray: PdfColorSpace = {
    kind: 'DeviceGray',
    n: 1,
    initial: [0],
    toRgb: (c) => {
        const v = byte(clamp01(c[0] ?? 0) * 255);

        return [v, v, v];
    },
    defaultDecode: () => [0, 1]
};

const rgb: PdfColorSpace = {
    kind: 'DeviceRGB',
    n: 3,
    initial: [0, 0, 0],
    toRgb: (c) => [byte(clamp01(c[0] ?? 0) * 255), byte(clamp01(c[1] ?? 0) * 255), byte(clamp01(c[2] ?? 0) * 255)],
    defaultDecode: () => [0, 1, 0, 1, 0, 1]
};

const cmyk: PdfColorSpace = {
    kind: 'DeviceCMYK',
    n: 4,
    initial: [0, 0, 0, 1],
    toRgb: (c) => cmykToRgb(c[0] ?? 0, c[1] ?? 0, c[2] ?? 0, c[3] ?? 0),
    defaultDecode: () => [0, 1, 0, 1, 0, 1, 0, 1]
};

const patternSpace: PdfColorSpace = {
    kind: 'Pattern',
    n: 0,
    initial: [],
    toRgb: () => [0, 0, 0],
    defaultDecode: () => []
};

/**
 * The three device spaces.
 *
 * @group Constants
 */
export const DEVICE_GRAY = gray;
export const DEVICE_RGB = rgb;
export const DEVICE_CMYK = cmyk;

function lab(reader: PdfReader, dict: PdfDict | null): PdfColorSpace {
    const white = (dict && reader.getArray(dict, 'WhitePoint')?.map((v) => Number(reader.resolve(v)))) || [0.9505, 1, 1.089];
    const range = (dict && reader.getArray(dict, 'Range')?.map((v) => Number(reader.resolve(v)))) || [-100, 100, -100, 100];
    const gamma = (v: number): number => {
        const c = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;

        return byte(clamp01(c) * 255);
    };
    const f = (x: number): number => (x >= 6 / 29 ? x * x * x : (108 / 841) * (x - 4 / 29));

    return {
        kind: 'Lab',
        n: 3,
        initial: [0, Math.max(range[0], Math.min(0, range[1])), Math.max(range[2], Math.min(0, range[3]))],
        toRgb: (c) => {
            const l = Math.min(Math.max(c[0] ?? 0, 0), 100);
            const a = Math.min(Math.max(c[1] ?? 0, range[0]), range[1]);
            const b = Math.min(Math.max(c[2] ?? 0, range[2]), range[3]);
            const m = (l + 16) / 116;
            const x = white[0] * f(m + a / 500);
            const y = white[1] * f(m);
            const z = white[2] * f(m - b / 200);
            // XYZ (D50-ish white as the file gives it) to linear sRGB.
            const lr = 3.1339 * x - 1.617 * y - 0.4906 * z;
            const lg = -0.9785 * x + 1.916 * y + 0.0333 * z;
            const lb = 0.072 * x - 0.229 * y + 1.4057 * z;

            return [gamma(lr), gamma(lg), gamma(lb)];
        },
        defaultDecode: () => [0, 100, range[0], range[1], range[2], range[3]]
    };
}

function indexed(base: PdfColorSpace, hival: number, table: Uint8Array): PdfColorSpace {
    const palette: Rgb[] = [];
    const n = base.n;

    for (let i = 0; i <= hival; i++) {
        const comps: number[] = [];

        for (let j = 0; j < n; j++) {
            const raw = table[i * n + j] ?? 0;
            const decode = base.defaultDecode(8);

            comps.push(decode[j * 2] + (raw / 255) * (decode[j * 2 + 1] - decode[j * 2]));
        }

        palette.push(base.toRgb(comps));
    }

    return {
        kind: 'Indexed',
        n: 1,
        initial: [0],
        base,
        toRgb: (c) => palette[Math.min(Math.max(Math.round(c[0] ?? 0), 0), hival)] ?? [0, 0, 0],
        defaultDecode: (bpc) => [0, Math.pow(2, bpc) - 1]
    };
}

function tinted(kind: 'Separation' | 'DeviceN', n: number, alternate: PdfColorSpace, tint: PdfFunction | null, paintsNothing: boolean): PdfColorSpace {
    const cache = new Map<number, Rgb>();

    return {
        kind,
        n,
        base: alternate,
        initial: new Array(n).fill(1),
        paintsNothing,
        toRgb: (c) => {
            if (n === 1) {
                const key = Math.round(clamp01(c[0] ?? 0) * 1023);
                const hit = cache.get(key);

                if (hit) return hit;

                const t = key / 1023;
                let value: Rgb;

                if (tint) {
                    value = alternate.toRgb(tint([t]));
                } else {
                    const v = byte((1 - t) * 255);

                    value = [v, v, v];
                }

                cache.set(key, value);

                return value;
            }

            if (!tint) {
                const v = byte((1 - clamp01(c[0] ?? 0)) * 255);

                return [v, v, v];
            }

            return alternate.toRgb(tint(Array.from(c)));
        },
        defaultDecode: () => new Array(n).fill(0).flatMap(() => [0, 1])
    };
}

/**
 * A page's place to look names up: the `/ColorSpace` resources.
 *
 * @group Interface
 */
export interface ColorSpaceContext {
    reader: PdfReader;
    cache: Map<PdfObject, Promise<PdfColorSpace>>;
}

function fromComponents(n: number): PdfColorSpace {
    return n === 1 ? gray : n === 4 ? cmyk : rgb;
}

/**
 * Builds the colour space an object names or describes. `resources` is where a name that is not a device space is looked up.
 * An object that cannot be understood gives DeviceGray, which keeps the rest of the page drawing.
 *
 * @group Method
 */
export async function loadColorSpace(context: ColorSpaceContext, object: PdfObject | undefined, resources: PdfDict | null, depth = 0): Promise<PdfColorSpace> {
    const reader = context.reader;
    const raw = object;
    const resolved = reader.resolve(object);

    if (depth > 6) return gray;

    if (resolved instanceof PdfName) {
        switch (resolved.value) {
            case 'DeviceGray':
            case 'G':
            case 'CalGray':
                return gray;
            case 'DeviceRGB':
            case 'RGB':
            case 'CalRGB':
                return rgb;
            case 'DeviceCMYK':
            case 'CMYK':
                return cmyk;
            case 'Pattern':
                return patternSpace;
            default: {
                const spaces = resources ? reader.getDict(resources, 'ColorSpace') : null;
                const entry = spaces?.get(resolved.value);

                if (entry === undefined || (reader.resolve(entry) instanceof PdfName && (reader.resolve(entry) as PdfName).value === resolved.value)) return gray;

                return loadColorSpace(context, entry, resources, depth + 1);
            }
        }
    }

    if (!Array.isArray(resolved) || !resolved.length) return gray;

    const key = raw && typeof raw === 'object' ? raw : resolved;
    const hit = context.cache.get(key);

    if (hit) return hit;

    const promise = build(context, resolved, resources, depth);

    context.cache.set(key, promise);

    return promise;
}

async function build(context: ColorSpaceContext, array: PdfObject[], resources: PdfDict | null, depth: number): Promise<PdfColorSpace> {
    const reader = context.reader;
    const head = reader.resolve(array[0]);
    const name = head instanceof PdfName ? head.value : '';

    try {
        switch (name) {
            case 'DeviceGray':
            case 'G':
            case 'CalGray':
                return gray;
            case 'DeviceRGB':
            case 'RGB':
            case 'CalRGB':
                return rgb;
            case 'DeviceCMYK':
            case 'CMYK':
                return cmyk;
            case 'Lab': {
                const dict = reader.resolve(array[1]);

                return lab(reader, dict instanceof PdfDict ? dict : null);
            }
            case 'ICCBased': {
                const stream = reader.resolve(array[1]);

                if (!(stream instanceof PdfStream)) return gray;

                const n = reader.getNumber(stream.dict, 'N');

                if (n === 1 || n === 3 || n === 4) return fromComponents(n);

                const alternate = stream.dict.get('Alternate');

                return alternate ? loadColorSpace(context, alternate, resources, depth + 1) : rgb;
            }
            case 'Indexed':
            case 'I': {
                const base = await loadColorSpace(context, array[1], resources, depth + 1);
                const hival = Math.min(Math.max(Number(reader.resolve(array[2])) || 0, 0), 255);
                const lookup = reader.resolve(array[3]);
                let table: Uint8Array = new Uint8Array(0);

                if (lookup instanceof PdfString) table = lookup.bytes;
                else if (lookup instanceof PdfStream) table = (await reader.decodeStream(lookup)).data;

                return indexed(base, hival, table);
            }
            case 'Separation': {
                const colorant = reader.resolve(array[1]);
                const alternate = await loadColorSpace(context, array[2], resources, depth + 1);
                const tint = await loadFunction(reader, array[3]);
                const colorantName = colorant instanceof PdfName ? colorant.value : '';

                return tinted('Separation', 1, alternate, tint, colorantName === 'None');
            }
            case 'DeviceN': {
                const names = reader.resolve(array[1]);
                const alternate = await loadColorSpace(context, array[2], resources, depth + 1);
                const tint = await loadFunction(reader, array[3]);
                const n = Array.isArray(names) ? names.length : 1;

                return tinted('DeviceN', n, alternate, tint, false);
            }
            case 'Pattern': {
                if (array.length < 2) return patternSpace;

                const base = await loadColorSpace(context, array[1], resources, depth + 1);

                return { ...patternSpace, base };
            }
            default:
                return gray;
        }
    } catch {
        return gray;
    }
}

/**
 * The device colour space of an operator such as `g`, `rg` or `k`.
 *
 * @group Method
 */
export function deviceSpaceOfComponents(count: number): PdfColorSpace {
    return fromComponents(count);
}
