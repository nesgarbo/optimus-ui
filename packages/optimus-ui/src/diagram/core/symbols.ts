/**
 * Symbols: validation of reusable drawings, a safe SVG and PNG importer, the registry that rendering reads from and the
 * helpers that turn a definition into a node record. Definitions are inert data; nothing here touches the DOM.
 *
 * @module diagram/core/symbols
 */
import type {
    DiagramData,
    DiagramDiagnostic,
    DiagramJsonValue,
    DiagramMatrix,
    DiagramNodeRecord,
    DiagramPortRecord,
    DiagramReadonly,
    DiagramResolvedSymbol,
    DiagramSymbolCreation,
    DiagramSymbolDefinition,
    DiagramSymbolGraphic,
    DiagramSymbolLimits,
    DiagramSymbolPort,
    DiagramSymbolReference,
    DiagramSymbolRegistry
} from '@openng/optimus-ui/types/diagram';
import { isValidDiagramId } from './ids';
import { multiplyMatrix } from './geometry';
import { cloneJson, deepEqual, deepFreeze, isPlainObject } from './utils';

/** The supported-profile bounds of one symbol and of a registry. They are limits of this profile, not of an arbitrary image loader. */
export const DIAGRAM_SYMBOL_LIMITS: DiagramSymbolLimits = Object.freeze({
    graphics: 256,
    ports: 64,
    pathLength: 32768,
    pathCommands: 1024,
    dimension: 4096,
    coordinate: 65536,
    pngBytes: 1048576,
    svgLength: 131072,
    registrations: 512
});

const PAINT = /^(?:nodeFill|currentColor|none|transparent|#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))$/;
const KEY = /^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/;
const BOUNDARY = /^[A-Za-z][A-Za-z0-9._-]{0,63}$/;
const NUMBER = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const CONTROL = /[\u0000-\u001F\u007F]/;
const MAX_TEXT = 256;
const MAX_SYMBOL_ID = 64;
const PNG_PREFIX = 'data:image/png;base64,';

/** Whether `value` is a paint a symbol may use: a theme token, `none`, `transparent` or a hexadecimal color. */
export function isDiagramSymbolPaint(value: unknown): value is string {
    return typeof value === 'string' && PAINT.test(value);
}

const roundNumber = (n: number): number => Math.round(n * 1e4) / 1e4;

// ---- paths -----------------------------------------------------------------------------------------------------------

const ARITY: Readonly<Record<string, number>> = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 };
const TOKEN = /[\s,]*(?:([A-Za-z])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?))/y;

/**
 * Normalizes a path to explicit absolute `M`, `L`, `H`, `V`, `C`, `Q` and `Z` commands separated by single spaces. Implicit repetitions, relative
 * commands and arcs are rejected, so every symbol path means the same thing in every renderer and in the export grammar.
 *
 * @throws Error when the path is outside that profile.
 */
export function normalizeDiagramSymbolPath(input: string): string {
    const { pathLength, pathCommands, coordinate } = DIAGRAM_SYMBOL_LIMITS;

    if (typeof input !== 'string' || !input.trim()) throw new Error('A symbol path must be a non-empty string.');
    if (input.length > pathLength) throw new Error('A symbol path is too long.');

    const tokens: (string | number)[] = [];

    TOKEN.lastIndex = 0;

    for (;;) {
        const at = TOKEN.lastIndex;
        const match = TOKEN.exec(input);

        if (!match) {
            if (!/^[\s,]*$/.test(input.slice(at))) throw new Error('A symbol path contains an unsupported token.');

            break;
        }

        tokens.push(match[1] !== undefined ? match[1] : Number(match[2]));
    }

    const out: string[] = [];
    let commands = 0;

    for (let i = 0; i < tokens.length;) {
        const command = tokens[i++];

        if (typeof command !== 'string' || !(command in ARITY)) throw new Error('A symbol path may use only absolute M, L, H, V, C, Q and Z commands, each written out in full.');
        if (commands === 0 && command !== 'M') throw new Error('A symbol path must start with M.');
        if (++commands > pathCommands) throw new Error('A symbol path has too many commands.');

        const values: number[] = [];

        for (let n = 0; n < ARITY[command]; n++) {
            const value = tokens[i++];

            if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > coordinate) throw new Error('A symbol path command has a missing or out of range coordinate.');

            values.push(roundNumber(value));
        }

        // A number after a complete command would be an implicit repetition.
        if (typeof tokens[i] === 'number') throw new Error('Implicit command repetition is not supported; write each command out.');

        out.push([command, ...values].join(' '));
    }

    return out.join(' ');
}

// ---- PNG -------------------------------------------------------------------------------------------------------------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX = new Map([...B64].map((c, i) => [c, i]));

function decodeBase64(text: string, maxBytes: number): Uint8Array | null {
    if (text.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(text)) return null;

    const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;
    const size = (text.length / 4) * 3 - padding;

    if (size > maxBytes) return null;

    const bytes = new Uint8Array(size);
    let o = 0;

    for (let i = 0; i < text.length; i += 4) {
        let acc = 0;

        for (let j = 0; j < 4; j++) acc = (acc << 6) | (text[i + j] === '=' ? 0 : B64_INDEX.get(text[i + j])!);

        if (o < size) bytes[o++] = (acc >> 16) & 255;
        if (o < size) bytes[o++] = (acc >> 8) & 255;
        if (o < size) bytes[o++] = acc & 255;
    }

    return bytes;
}

let crcTable: Uint32Array | undefined;

function crc32(bytes: Uint8Array, start: number, end: number): number {
    if (!crcTable) {
        crcTable = new Uint32Array(256);

        for (let n = 0; n < 256; n++) {
            let c = n;

            for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;

            crcTable[n] = c >>> 0;
        }
    }

    let crc = 0xffffffff;

    for (let i = start; i < end; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);

    return (crc ^ 0xffffffff) >>> 0;
}

const COLOR_TYPE_DEPTHS: Readonly<Record<number, readonly number[]>> = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

/**
 * Validates a bounded static PNG data URL by its container alone: signature, `IHDR`, `IDAT`, `IEND` and optional `PLTE` and `tRNS`, with
 * checksums, a noninterlaced standard profile, at most 1 MiB and 4,194,304 pixels. Browsers still own pixel decoding.
 *
 * @returns The source unchanged.
 * @throws Error for a remote URL, another type, an unsupported chunk or a damaged container.
 */
export function validateDiagramSymbolImage(source: string): string {
    if (typeof source !== 'string' || !source.startsWith(PNG_PREFIX)) throw new Error('A symbol image must be a data:image/png;base64 URL.');

    const bytes = decodeBase64(source.slice(PNG_PREFIX.length), DIAGRAM_SYMBOL_LIMITS.pngBytes);

    if (!bytes) throw new Error('The symbol image is not valid base64 or exceeds the size limit.');
    if (bytes.length < 45 || PNG_SIGNATURE.some((v, i) => bytes[i] !== v)) throw new Error('The symbol image is not a PNG.');

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 8;
    let index = 0;
    let idat = false;
    let afterIdat = false;
    let palette = false;
    let end = false;
    let colorType = 0;

    while (offset < bytes.length) {
        if (end) throw new Error('The PNG has data after IEND.');
        if (offset + 12 > bytes.length) throw new Error('The PNG is truncated.');

        const length = view.getUint32(offset);
        const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);

        if (length > bytes.length || offset + 12 + length > bytes.length) throw new Error('The PNG is truncated.');
        if (crc32(bytes, offset + 4, offset + 8 + length) !== view.getUint32(offset + 8 + length)) throw new Error('The PNG has a damaged chunk.');

        if (index === 0 && type !== 'IHDR') throw new Error('The PNG must start with IHDR.');

        switch (type) {
            case 'IHDR': {
                if (index !== 0 || length !== 13) throw new Error('The PNG header is malformed.');

                const width = view.getUint32(offset + 8);
                const height = view.getUint32(offset + 12);
                const depth = bytes[offset + 16];

                colorType = bytes[offset + 17];

                if (width < 1 || height < 1 || width * height > 4194304) throw new Error('The PNG dimensions are outside the supported range.');
                if (!COLOR_TYPE_DEPTHS[colorType]?.includes(depth)) throw new Error('The PNG color type or bit depth is not supported.');
                if (bytes[offset + 18] !== 0 || bytes[offset + 19] !== 0 || bytes[offset + 20] !== 0) throw new Error('The PNG must use standard compression, standard filters and no interlacing.');

                break;
            }
            case 'PLTE':
                if (idat || palette || length === 0 || length % 3 !== 0 || length > 768 || colorType === 0 || colorType === 4) throw new Error('The PNG palette is not supported here.');

                palette = true;
                break;
            case 'tRNS':
                if (idat || colorType === 4 || colorType === 6) throw new Error('The PNG transparency chunk is not supported here.');

                break;
            case 'IDAT':
                if (afterIdat) throw new Error('The PNG image data is not contiguous.');
                if (colorType === 3 && !palette) throw new Error('An indexed PNG needs a palette.');

                idat = true;
                break;
            case 'IEND':
                if (!idat || length !== 0) throw new Error('The PNG has no image data.');

                end = true;
                break;
            default:
                throw new Error('The PNG has an unsupported chunk.');
        }

        if (idat && type !== 'IDAT') afterIdat = true;

        offset += 12 + length;
        index++;
    }

    if (!end) throw new Error('The PNG is missing IEND.');

    return source;
}

// ---- definitions -----------------------------------------------------------------------------------------------------

type Mutable = Record<string, unknown>;

class Analyzer {
    readonly diagnostics: DiagramDiagnostic[] = [];

    add(code: DiagramDiagnostic['code'], path: string, message: string): void {
        if (this.diagnostics.length < 32) this.diagnostics.push({ code, path, message });
    }

    num(value: unknown, path: string, options: { min?: number; max?: number; positive?: boolean } = {}): number {
        const { coordinate } = DIAGRAM_SYMBOL_LIMITS;

        if (typeof value !== 'number' || !Number.isFinite(value)) {
            this.add('invalid-geometry', path, 'Must be a finite number.');

            return 0;
        }

        const min = options.min ?? -coordinate;
        const max = options.max ?? coordinate;

        if (value < min || value > max || (options.positive && value <= 0)) this.add('invalid-geometry', path, options.positive ? `Must be greater than 0 and at most ${max}.` : `Must be between ${min} and ${max}.`);

        return value;
    }

    keys(value: Mutable, allowed: readonly string[], path: string): void {
        for (const key of Object.keys(value)) if (!allowed.includes(key)) this.add('invalid-schema', `${path}/${key.replace(/[~/]/g, '_')}`, 'Unknown property.');
    }

    text(value: unknown, path: string, max: number, allowEmpty = false): string {
        if (typeof value !== 'string' || (!allowEmpty && !value.trim()) || value.length > max || CONTROL.test(value)) {
            this.add('invalid-schema', path, `Must be a string of at most ${max} characters${allowEmpty ? '' : ', not empty'}, without control characters.`);

            return '';
        }

        return value;
    }
}

const PAINT_KEYS = ['fill', 'stroke', 'strokeWidth', 'strokeDash', 'opacity', 'transform'] as const;
const GRAPHIC_KEYS: Readonly<Record<string, readonly string[]>> = {
    path: ['kind', 'key', 'd', ...PAINT_KEYS],
    rect: ['kind', 'key', 'x', 'y', 'width', 'height', 'rx', ...PAINT_KEYS],
    ellipse: ['kind', 'key', 'cx', 'cy', 'rx', 'ry', ...PAINT_KEYS],
    text: ['kind', 'key', 'x', 'y', 'text', 'fontSize', 'anchor', ...PAINT_KEYS],
    image: ['kind', 'key', 'x', 'y', 'width', 'height', 'source', ...PAINT_KEYS]
};

function analyzeGraphic(an: Analyzer, input: unknown, path: string): DiagramSymbolGraphic | null {
    if (!isPlainObject(input) || typeof input['kind'] !== 'string' || !(input['kind'] in GRAPHIC_KEYS)) {
        an.add('invalid-schema', path, 'Must be a path, rect, ellipse, text or image graphic.');

        return null;
    }

    const kind = input['kind'];

    an.keys(input, GRAPHIC_KEYS[kind], path);

    if (typeof input['key'] !== 'string' || !KEY.test(input['key'])) an.add('invalid-id', `${path}/key`, 'Must be 1-32 ASCII letters, digits, dots, underscores or hyphens.');

    const out: Mutable = { kind, key: input['key'] };
    const n = (name: string, options?: Parameters<Analyzer['num']>[2]) => an.num(input[name], `${path}/${name}`, options);

    switch (kind) {
        case 'path':
            try {
                out['d'] = normalizeDiagramSymbolPath(input['d'] as string);
            } catch (error) {
                an.add('invalid-geometry', `${path}/d`, (error as Error).message);
            }

            break;
        case 'rect':
            out['x'] = n('x');
            out['y'] = n('y');
            out['width'] = n('width', { min: 0, max: DIAGRAM_SYMBOL_LIMITS.dimension });
            out['height'] = n('height', { min: 0, max: DIAGRAM_SYMBOL_LIMITS.dimension });

            if (input['rx'] !== undefined) out['rx'] = n('rx', { min: 0, max: DIAGRAM_SYMBOL_LIMITS.dimension });

            break;
        case 'ellipse':
            out['cx'] = n('cx');
            out['cy'] = n('cy');
            out['rx'] = n('rx', { min: 0, max: DIAGRAM_SYMBOL_LIMITS.dimension });
            out['ry'] = n('ry', { min: 0, max: DIAGRAM_SYMBOL_LIMITS.dimension });
            break;
        case 'text':
            out['x'] = n('x');
            out['y'] = n('y');
            out['text'] = an.text(input['text'], `${path}/text`, MAX_TEXT);
            out['fontSize'] = n('fontSize', { positive: true, max: 1024 });

            if (input['anchor'] !== undefined) {
                if (input['anchor'] === 'start' || input['anchor'] === 'middle' || input['anchor'] === 'end') out['anchor'] = input['anchor'];
                else an.add('invalid-schema', `${path}/anchor`, 'Must be start, middle or end.');
            }

            break;
        case 'image':
            out['x'] = n('x');
            out['y'] = n('y');
            out['width'] = n('width', { positive: true, max: DIAGRAM_SYMBOL_LIMITS.dimension });
            out['height'] = n('height', { positive: true, max: DIAGRAM_SYMBOL_LIMITS.dimension });

            try {
                out['source'] = validateDiagramSymbolImage(input['source'] as string);
            } catch (error) {
                an.add('invalid-schema', `${path}/source`, (error as Error).message);
            }

            break;
    }

    for (const paint of ['fill', 'stroke'] as const) {
        if (input[paint] === undefined) continue;

        if (isDiagramSymbolPaint(input[paint])) out[paint] = input[paint];
        else an.add('invalid-schema', `${path}/${paint}`, 'Must be nodeFill, currentColor, none, transparent or a #RGB, #RRGGBB or #RRGGBBAA color.');
    }

    if (input['strokeWidth'] !== undefined) out['strokeWidth'] = n('strokeWidth', { min: 0, max: 256 });

    if (input['strokeDash'] !== undefined) {
        const dash = input['strokeDash'];

        if (!Array.isArray(dash) || dash.length < 1 || dash.length > 8 || !dash.every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 4096) || !dash.some((v) => v > 0)) {
            an.add('invalid-schema', `${path}/strokeDash`, 'Must be 1-8 lengths from 0 to 4096 with at least one above zero.');
        } else out['strokeDash'] = [...dash];
    }

    if (input['opacity'] !== undefined) out['opacity'] = n('opacity', { min: 0, max: 1 });

    if (input['transform'] !== undefined) {
        const t = input['transform'];

        if (!isPlainObject(t)) an.add('invalid-schema', `${path}/transform`, 'Must be a matrix with a, b, c, d, e and f.');
        else {
            an.keys(t, ['a', 'b', 'c', 'd', 'e', 'f'], `${path}/transform`);
            out['transform'] = {
                a: an.num(t['a'], `${path}/transform/a`),
                b: an.num(t['b'], `${path}/transform/b`),
                c: an.num(t['c'], `${path}/transform/c`),
                d: an.num(t['d'], `${path}/transform/d`),
                e: an.num(t['e'], `${path}/transform/e`),
                f: an.num(t['f'], `${path}/transform/f`)
            };
        }
    }

    return out as unknown as DiagramSymbolGraphic;
}

function analyzePorts(an: Analyzer, input: unknown, width: number, height: number): DiagramSymbolPort[] {
    const out: DiagramSymbolPort[] = [];

    if (!Array.isArray(input) || input.length > DIAGRAM_SYMBOL_LIMITS.ports) {
        an.add('resource-limit', '/ports', `Must be a list of at most ${DIAGRAM_SYMBOL_LIMITS.ports} ports.`);

        return out;
    }

    const keys = new Set<string>();

    input.forEach((port: unknown, i) => {
        const path = `/ports/${i}`;

        if (!isPlainObject(port)) return an.add('invalid-schema', path, 'Must be a port object.');

        an.keys(port, ['key', 'position', 'direction'], path);

        const key = port['key'];

        if (typeof key !== 'string' || !KEY.test(key)) an.add('invalid-id', `${path}/key`, 'Must be 1-32 ASCII letters, digits, dots, underscores or hyphens.');
        else if (keys.has(key)) an.add('duplicate-id', `${path}/key`, 'Port keys must be unique.');
        else keys.add(key);

        const position = port['position'];
        let point = { x: 0, y: 0 };

        if (!isPlainObject(position)) an.add('invalid-schema', `${path}/position`, 'Must be a point.');
        else {
            an.keys(position, ['x', 'y'], `${path}/position`);
            point = { x: an.num(position['x'], `${path}/position/x`, { min: 0, max: width }), y: an.num(position['y'], `${path}/position/y`, { min: 0, max: height }) };
        }

        const direction = port['direction'];

        if (direction !== undefined && direction !== 'input' && direction !== 'output' && direction !== 'both') an.add('invalid-schema', `${path}/direction`, 'Must be input, output or both.');

        out.push({ key: key as string, position: point, ...(direction !== undefined ? { direction: direction as DiagramSymbolPort['direction'] } : {}) });
    });

    return out;
}

/**
 * Checks a candidate definition and returns the normalized copy or every problem found, with JSON Pointer paths. Messages never echo values.
 * Unknown properties are rejected: a definition is inert data and nothing may ride along unnoticed.
 */
export function diagnoseDiagramSymbol(input: unknown): { ok: true; value: DiagramReadonly<DiagramSymbolDefinition> } | { ok: false; diagnostics: readonly DiagramDiagnostic[] } {
    const an = new Analyzer();

    if (!isPlainObject(input)) return { ok: false, diagnostics: [{ code: 'invalid-schema', path: '', message: 'A symbol definition must be an object.' }] };

    an.keys(input, ['id', 'name', 'description', 'category', 'width', 'height', 'boundary', 'graphics', 'ports'], '');

    if (!isValidDiagramId(input['id']) || (input['id'] as string).length > MAX_SYMBOL_ID) an.add('invalid-id', '/id', `Must be a valid ID of at most ${MAX_SYMBOL_ID} characters.`);

    const name = an.text(input['name'], '/name', 128);
    const description = an.text(input['description'], '/description', 512, true);
    const category = an.text(input['category'], '/category', 64);
    const { dimension } = DIAGRAM_SYMBOL_LIMITS;
    const width = an.num(input['width'], '/width', { min: 1, max: dimension });
    const height = an.num(input['height'], '/height', { min: 1, max: dimension });

    if (typeof input['boundary'] !== 'string' || !BOUNDARY.test(input['boundary'])) an.add('invalid-schema', '/boundary', 'Must be a shape name.');

    const graphics: DiagramSymbolGraphic[] = [];

    if (!Array.isArray(input['graphics']) || input['graphics'].length > DIAGRAM_SYMBOL_LIMITS.graphics) an.add('resource-limit', '/graphics', `Must be a list of at most ${DIAGRAM_SYMBOL_LIMITS.graphics} graphics.`);
    else {
        const keys = new Set<string>();

        input['graphics'].forEach((g: unknown, i) => {
            const graphic = analyzeGraphic(an, g, `/graphics/${i}`);

            if (!graphic) return;
            if (keys.has(graphic.key)) an.add('duplicate-id', `/graphics/${i}/key`, 'Graphic keys must be unique.');

            keys.add(graphic.key);
            graphics.push(graphic);
        });
    }

    const ports = analyzePorts(an, input['ports'], width, height);

    if (an.diagnostics.length) return { ok: false, diagnostics: an.diagnostics };

    const value = deepFreeze({ id: input['id'] as string, name, description, category, width, height, boundary: input['boundary'] as string, graphics, ports });

    return { ok: true, value };
}

/**
 * Validates a definition and returns a detached, frozen, normalized copy (paths in explicit absolute form).
 *
 * @throws Error naming the first problem and its JSON Pointer.
 */
export function validateDiagramSymbol(input: unknown): DiagramReadonly<DiagramSymbolDefinition> {
    const result = diagnoseDiagramSymbol(input);

    if (result.ok === false) throw new Error(`Invalid symbol definition at ${result.diagnostics[0].path || '/'}: ${result.diagnostics[0].message}`);

    return result.value;
}

// ---- references and nodes --------------------------------------------------------------------------------------------

function isJson(value: unknown, depth = 0): value is DiagramJsonValue {
    if (value === null || typeof value === 'boolean' || typeof value === 'string') return true;
    if (typeof value === 'number') return Number.isFinite(value);
    if (depth > 16) return false;
    if (Array.isArray(value)) return value.every((v) => isJson(v, depth + 1));

    return isPlainObject(value) && Object.values(value).every((v) => isJson(v, depth + 1));
}

/** Checks a symbol configuration and returns a detached copy: `fill` and `stroke` are paints, `text` is a string, other keys are any JSON. Throws on a bad value. */
export function validateDiagramSymbolConfig(config: unknown): DiagramData {
    if (!isPlainObject(config) || !isJson(config)) throw new Error('A symbol config must be a plain JSON object.');

    for (const key of ['fill', 'stroke'] as const) if (config[key] !== undefined && !isDiagramSymbolPaint(config[key])) throw new Error(`The symbol config ${key} is not a supported paint.`);

    if (config['text'] !== undefined && (typeof config['text'] !== 'string' || config['text'].length > MAX_TEXT || CONTROL.test(config['text']))) throw new Error('The symbol config text must be a short string.');

    return cloneJson(config as DiagramData);
}

/** The inert `extensions.primeuiSymbol` reference of a node, or null when it has none or it is malformed. */
export function diagramSymbolReference(node: DiagramReadonly<DiagramNodeRecord>): DiagramReadonly<DiagramSymbolReference> | null {
    const value = (node.extensions as Record<string, unknown> | undefined)?.['primeuiSymbol'];

    if (!isPlainObject(value) || !isValidDiagramId(value['id'])) return null;

    if (value['config'] !== undefined && !(isPlainObject(value['config']) && isJson(value['config']))) return null;

    return deepFreeze({ id: value['id'] as string, ...(value['config'] !== undefined ? { config: cloneJson(value['config'] as DiagramData) } : {}) });
}

const PORT_DIRECTION = { input: 'in', output: 'out', both: 'both' } as const;

/**
 * A pure creation plan: a `type: 'symbol'` node that saves `extensions.primeuiSymbol: { id, config }` and one dynamic port per symbol port, named
 * `${nodeId}:${portKey}` and linked by `extensions.primeuiSymbolPort`. It neither registers the definition nor inserts the node.
 *
 * @throws Error for an invalid definition, ID, size or configuration.
 */
export function createDiagramSymbolNode(definition: DiagramReadonly<DiagramSymbolDefinition>, creation: DiagramSymbolCreation): DiagramNodeRecord {
    const symbol = validateDiagramSymbol(definition);
    const { id, pageId, layerId, parentId, bounds } = creation;

    for (const value of [id, pageId, layerId, ...(parentId !== undefined ? [parentId] : [])]) if (!isValidDiagramId(value)) throw new Error('The node, page, layer and parent IDs must be valid diagram IDs.');

    if (!bounds || ![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) || bounds.width <= 0 || bounds.height <= 0) throw new Error('The node bounds must be finite with a positive size.');

    const rotation = creation.rotation ?? 0;

    if (!Number.isFinite(rotation)) throw new Error('The rotation must be finite.');

    const config = creation.config === undefined ? undefined : validateDiagramSymbolConfig(creation.config);
    const ports: DiagramPortRecord[] = symbol.ports.map((port) => {
        const portId = `${id}:${port.key}`;

        if (!isValidDiagramId(portId)) throw new Error('The node ID is too long to form port IDs.');

        return {
            id: portId,
            position: { x: roundNumber(port.position.x / symbol.width), y: roundNumber(port.position.y / symbol.height) },
            mode: 'dynamic',
            ...(port.direction ? { direction: PORT_DIRECTION[port.direction] } : {}),
            extensions: { primeuiSymbolPort: port.key }
        };
    });
    const node: DiagramNodeRecord = {
        id,
        pageId,
        layerId,
        type: 'symbol',
        bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height },
        rotation,
        ports,
        labels: [],
        extensions: { primeuiSymbol: { id: symbol.id, ...(config ? { config } : {}) } }
    };

    if (parentId !== undefined) node.parentId = parentId;
    if (creation.data !== undefined) node.data = cloneJson(creation.data as DiagramData);

    return node;
}

/**
 * Applies a node's configuration to a definition: `fill` replaces `nodeFill`, `stroke` replaces `currentColor` and `text` replaces every text
 * graphic. Explicit hexadecimal paints keep their authored value. Ports come from the definition, named after the node.
 *
 * @throws Error when the node's reference is missing, names another symbol or carries an invalid configuration.
 */
export function resolveDiagramSymbol(node: DiagramReadonly<DiagramNodeRecord>, definition: DiagramReadonly<DiagramSymbolDefinition>): DiagramReadonly<DiagramResolvedSymbol> {
    const reference = diagramSymbolReference(node);

    if (!reference) throw new Error('The node has no valid symbol reference.');
    if (reference.id !== definition.id) throw new Error('The node references a different symbol.');

    const config = validateDiagramSymbolConfig(reference.config ?? {});
    const fill = config['fill'] as string | undefined;
    const stroke = config['stroke'] as string | undefined;
    const text = config['text'] as string | undefined;
    const swap = (paint: string | undefined): string | undefined => (paint === 'nodeFill' && fill !== undefined ? fill : paint === 'currentColor' && stroke !== undefined ? stroke : paint);
    const graphics = definition.graphics.map((source) => {
        const graphic = cloneJson(source) as DiagramSymbolGraphic;

        if (graphic.fill !== undefined) graphic.fill = swap(graphic.fill);
        if (graphic.stroke !== undefined) graphic.stroke = swap(graphic.stroke);
        if (graphic.kind === 'text' && text !== undefined) graphic.text = text;

        return graphic;
    });

    return deepFreeze({
        id: definition.id,
        name: definition.name,
        description: definition.description,
        category: definition.category,
        width: definition.width,
        height: definition.height,
        boundary: definition.boundary,
        boundaryPolicy: 'conservative' as const,
        clip: true as const,
        graphics,
        ports: definition.ports.map((p) => ({ id: `${node.id}:${p.key}`, key: p.key, position: { x: p.position.x, y: p.position.y }, ...(p.direction ? { direction: p.direction } : {}) })),
        scale: { x: node.bounds.width / definition.width, y: node.bounds.height / definition.height },
        config
    });
}

// ---- registry --------------------------------------------------------------------------------------------------------

class SymbolRegistry implements DiagramSymbolRegistry {
    private map: Map<string, DiagramReadonly<DiagramSymbolDefinition>> = new Map();
    private readonly listeners = new Set<() => void>();
    private disposed = false;

    get isDisposed(): boolean {
        return this.disposed;
    }

    get snapshot(): ReadonlyMap<string, DiagramReadonly<DiagramSymbolDefinition>> {
        return this.map;
    }

    get(id: string): DiagramReadonly<DiagramSymbolDefinition> | undefined {
        return this.map.get(id);
    }

    has(id: string): boolean {
        return this.map.has(id);
    }

    list(): readonly DiagramReadonly<DiagramSymbolDefinition>[] {
        return [...this.map.values()];
    }

    register(definition: unknown): () => void {
        if (this.disposed) throw new Error('The symbol registry is disposed.');

        const value = validateDiagramSymbol(definition);

        if (!this.map.has(value.id) && this.map.size >= DIAGRAM_SYMBOL_LIMITS.registrations) throw new Error('The symbol registry is full.');

        this.publish((next) => next.set(value.id, value));

        // The removal checks identity, so an older registration cannot remove its replacement.
        return () => {
            if (!this.disposed && this.map.get(value.id) === value) this.publish((next) => next.delete(value.id));
        };
    }

    unregister(id: string): boolean {
        if (this.disposed || !this.map.has(id)) return false;

        this.publish((next) => next.delete(id));

        return true;
    }

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    }

    dispose(): void {
        if (this.disposed) return;

        this.disposed = true;
        this.map = new Map();
        this.listeners.clear();
    }

    /** One new map and one notification per change. */
    private publish(change: (next: Map<string, DiagramReadonly<DiagramSymbolDefinition>>) => void): void {
        const next = new Map(this.map);

        change(next);
        this.map = next;

        for (const listener of [...this.listeners]) {
            try {
                listener();
            } catch {
                // A failing observer must not stop the others or undo the change.
            }
        }
    }
}

/** Creates an empty symbol registry. Dispose it with the model owner. */
export function createDiagramSymbolRegistry(): DiagramSymbolRegistry {
    return new SymbolRegistry();
}

/** Whether two validated definitions are the same drawing. */
export function diagramSymbolsEqual(a: DiagramReadonly<DiagramSymbolDefinition>, b: DiagramReadonly<DiagramSymbolDefinition>): boolean {
    return deepEqual(a, b);
}

// ---- SVG import ------------------------------------------------------------------------------------------------------

const SVG_PAINT_ATTRS = ['fill', 'stroke', 'stroke-width', 'opacity', 'transform'];
const SVG_ELEMENTS: Readonly<Record<string, readonly string[]>> = {
    svg: ['xmlns', 'viewBox', 'width', 'height'],
    g: SVG_PAINT_ATTRS,
    path: ['d', ...SVG_PAINT_ATTRS],
    rect: ['x', 'y', 'width', 'height', 'rx', 'ry', ...SVG_PAINT_ATTRS],
    circle: ['cx', 'cy', 'r', ...SVG_PAINT_ATTRS],
    ellipse: ['cx', 'cy', 'rx', 'ry', ...SVG_PAINT_ATTRS],
    line: ['x1', 'y1', 'x2', 'y2', ...SVG_PAINT_ATTRS],
    polyline: ['points', ...SVG_PAINT_ATTRS],
    polygon: ['points', ...SVG_PAINT_ATTRS],
    text: ['x', 'y', 'font-size', 'text-anchor', ...SVG_PAINT_ATTRS]
};
const TAG = /<(\/?)([A-Za-z][A-Za-z0-9:-]*)((?:\s+[A-Za-z_:][A-Za-z0-9_:.-]*="[^"<>]*")*)\s*(\/?)>/y;
const ATTRIBUTE = /\s+([A-Za-z_:][A-Za-z0-9_:.-]*)="([^"<>]*)"/g;
const MAX_SVG_DEPTH = 4;

interface Inherited {
    fill: string;
    stroke: string;
    strokeWidth: number;
    opacity: number;
    matrix: DiagramMatrix;
}

function svgNumber(value: string | undefined, name: string, fallback?: number): number {
    if (value === undefined) {
        if (fallback === undefined) throw new Error(`The SVG attribute ${name} is required.`);

        return fallback;
    }

    // Units, percentages and expressions are rejected: only plain numbers carry a defined meaning here.
    if (!NUMBER.test(value.trim())) throw new Error(`The SVG attribute ${name} must be a plain number.`);

    return Number(value);
}

function svgNumbers(value: string, name: string): number[] {
    const parts = value
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean);

    return parts.map((p) => svgNumber(p, name));
}

function svgPaint(value: string, name: string): string {
    const paint = value.trim();

    if (!isDiagramSymbolPaint(paint)) throw new Error(`The SVG ${name} is not a supported paint.`);

    return paint;
}

function svgTransform(value: string): DiagramMatrix {
    const match = /^\s*(matrix|translate|scale)\(([^()]*)\)\s*$/.exec(value);

    if (!match) throw new Error('The SVG transform must be one matrix, translate or scale.');

    const v = svgNumbers(match[2], 'transform');

    if (match[1] === 'matrix' && v.length === 6) return { a: v[0], b: v[1], c: v[2], d: v[3], e: v[4], f: v[5] };
    if (match[1] === 'translate' && (v.length === 1 || v.length === 2)) return { a: 1, b: 0, c: 0, d: 1, e: v[0], f: v[1] ?? 0 };
    if (match[1] === 'scale' && (v.length === 1 || v.length === 2)) return { a: v[0], b: 0, c: 0, d: v[1] ?? v[0], e: 0, f: 0 };

    throw new Error('The SVG transform has the wrong number of values.');
}

function svgPoints(value: string, minimum: number): string {
    const v = svgNumbers(value, 'points');

    if (v.length % 2 !== 0 || v.length < minimum * 2) throw new Error('The SVG points need coordinate pairs.');

    const parts: string[] = [];

    for (let i = 0; i < v.length; i += 2) parts.push(`${i === 0 ? 'M' : 'L'} ${v[i]} ${v[i + 1]}`);

    return parts.join(' ');
}

/**
 * Imports a restricted SVG into a symbol definition. The root must be one `svg` with `viewBox="0 0 width height"`; the only elements are `g`,
 * `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon` and plain `text`, with double-quoted allowlisted attributes. Scripts, styles,
 * references, `image`, `use`, entities, comments, declarations and arbitrary CSS paints fail the import. Unspecified `fill` is `currentColor` and
 * unspecified `stroke` is `none`, so imports follow the node's theme.
 *
 * @throws Error naming the reason; nothing is registered, so a failed import never replaces working artwork.
 */
export function importDiagramSymbolSvg(source: string, metadata: Pick<DiagramSymbolDefinition, 'id' | 'name' | 'description' | 'category' | 'ports'> & { boundary?: DiagramSymbolDefinition['boundary'] }): DiagramReadonly<DiagramSymbolDefinition> {
    if (typeof source !== 'string' || !source.trim()) throw new Error('The SVG source must be a non-empty string.');
    if (source.length > DIAGRAM_SYMBOL_LIMITS.svgLength) throw new Error('The SVG source is too large.');
    if (/<!|<\?|&/.test(source)) throw new Error('SVG comments, declarations, CDATA and entities are not supported.');

    const graphics: DiagramSymbolGraphic[] = [];
    const stack: { name: string; inherited: Inherited; text: string; leaf: boolean; attrs?: Map<string, string> }[] = [];
    let width = 0;
    let height = 0;
    let rootSeen = false;
    let rootClosed = false;
    let position = 0;

    const addGraphic = (graphic: Mutable) => {
        if (graphics.length >= DIAGRAM_SYMBOL_LIMITS.graphics) throw new Error('The SVG has too many shapes.');

        graphics.push({ key: `${graphic['kind']}-${graphics.length + 1}`, ...graphic } as unknown as DiagramSymbolGraphic);
    };

    const style = (attrs: Map<string, string>, parent: Inherited): Inherited => {
        const own = attrs.get('transform');
        const opacity = attrs.get('opacity');

        return {
            fill: attrs.has('fill') ? svgPaint(attrs.get('fill')!, 'fill') : parent.fill,
            stroke: attrs.has('stroke') ? svgPaint(attrs.get('stroke')!, 'stroke') : parent.stroke,
            strokeWidth: attrs.has('stroke-width') ? svgNumber(attrs.get('stroke-width'), 'stroke-width') : parent.strokeWidth,
            opacity: parent.opacity * (opacity !== undefined ? svgNumber(opacity, 'opacity') : 1),
            matrix: own !== undefined ? multiplyMatrix(parent.matrix, svgTransform(own)) : parent.matrix
        };
    };

    const paints = (s: Inherited, forced?: { fill: string }): Mutable => {
        const out: Mutable = { fill: forced ? forced.fill : s.fill, stroke: s.stroke };

        if (s.stroke !== 'none') out['strokeWidth'] = s.strokeWidth;
        if (s.opacity !== 1) out['opacity'] = s.opacity;

        const m = s.matrix;

        if (!(m.a === 1 && m.b === 0 && m.c === 0 && m.d === 1 && m.e === 0 && m.f === 0)) out['transform'] = { a: m.a, b: m.b, c: m.c, d: m.d, e: m.e, f: m.f };

        return out;
    };

    const shape = (name: string, attrs: Map<string, string>, s: Inherited) => {
        const n = (key: string, fallback?: number) => svgNumber(attrs.get(key), key, fallback);

        switch (name) {
            case 'path':
                addGraphic({ kind: 'path', d: normalizeDiagramSymbolPath(attrs.get('d') ?? ''), ...paints(s) });
                break;
            case 'rect': {
                const rx = attrs.has('rx') ? n('rx') : attrs.has('ry') ? n('ry') : 0;

                if (attrs.has('rx') && attrs.has('ry') && n('rx') !== n('ry')) throw new Error('The SVG rect must have equal rx and ry.');

                addGraphic({ kind: 'rect', x: n('x', 0), y: n('y', 0), width: n('width'), height: n('height'), ...(rx ? { rx } : {}), ...paints(s) });
                break;
            }
            case 'circle':
                addGraphic({ kind: 'ellipse', cx: n('cx', 0), cy: n('cy', 0), rx: n('r'), ry: n('r'), ...paints(s) });
                break;
            case 'ellipse':
                addGraphic({ kind: 'ellipse', cx: n('cx', 0), cy: n('cy', 0), rx: n('rx'), ry: n('ry'), ...paints(s) });
                break;
            case 'line':
                addGraphic({ kind: 'path', d: `M ${n('x1', 0)} ${n('y1', 0)} L ${n('x2', 0)} ${n('y2', 0)}`, ...paints(s, { fill: 'none' }) });
                break;
            case 'polyline':
                addGraphic({ kind: 'path', d: svgPoints(attrs.get('points') ?? '', 2), ...paints(s) });
                break;
            case 'polygon':
                addGraphic({ kind: 'path', d: svgPoints(attrs.get('points') ?? '', 2) + ' Z', ...paints(s) });
                break;
        }
    };

    while (position < source.length) {
        const lt = source.indexOf('<', position);
        const text = source.slice(position, lt === -1 ? source.length : lt);

        if (text.trim()) {
            if (stack.length && stack[stack.length - 1].name === 'text') stack[stack.length - 1].text += text;
            else throw new Error('Text is only allowed inside a text element.');
        } else if (text && stack.length && stack[stack.length - 1].name === 'text') stack[stack.length - 1].text += text;

        if (lt === -1) break;

        TAG.lastIndex = lt;

        const match = TAG.exec(source);

        if (!match) throw new Error('The SVG contains markup outside the supported profile.');

        position = TAG.lastIndex;

        const [, closing, name, rawAttrs, selfClosing] = match;
        const allowed = SVG_ELEMENTS[name];

        if (!allowed) throw new Error(`The SVG element ${name} is not supported.`);

        if (closing) {
            const top = stack.pop();

            if (!top || top.name !== name || rawAttrs.trim()) throw new Error('The SVG tags are not balanced.');

            if (name === 'text') {
                const content = top.text.replace(/\s+/g, ' ').trim();

                if (!content) throw new Error('An SVG text element is empty.');

                const attrs = top.attrs ?? new Map<string, string>();

                addGraphic({
                    kind: 'text',
                    x: svgNumber(attrs.get('x'), 'x', 0),
                    y: svgNumber(attrs.get('y'), 'y', 0),
                    text: content,
                    fontSize: svgNumber(attrs.get('font-size'), 'font-size', 16),
                    ...(attrs.has('text-anchor') ? { anchor: attrs.get('text-anchor') } : {}),
                    ...paints(top.inherited, { fill: top.inherited.fill }),
                    stroke: top.inherited.stroke
                });
            }

            if (!stack.length) rootClosed = true;

            continue;
        }

        if (rootClosed) throw new Error('The SVG has content after its root.');

        const attrs = new Map<string, string>();

        for (const m of rawAttrs.matchAll(ATTRIBUTE)) {
            if (!allowed.includes(m[1])) throw new Error(`The SVG attribute ${m[1]} is not supported on ${name}.`);
            if (attrs.has(m[1])) throw new Error('The SVG repeats an attribute.');

            attrs.set(m[1], m[2]);
        }

        if (!rootSeen) {
            if (name !== 'svg') throw new Error('The SVG root must be an svg element.');
            if (attrs.has('xmlns') && attrs.get('xmlns') !== 'http://www.w3.org/2000/svg') throw new Error('The SVG namespace is not supported.');

            const box = svgNumbers(attrs.get('viewBox') ?? '', 'viewBox');

            if (box.length !== 4 || box[0] !== 0 || box[1] !== 0) throw new Error('The SVG viewBox must be "0 0 width height".');

            [width, height] = [box[2], box[3]];

            if (!(width >= 1 && height >= 1 && width <= DIAGRAM_SYMBOL_LIMITS.dimension && height <= DIAGRAM_SYMBOL_LIMITS.dimension)) throw new Error('The SVG viewBox size is out of range.');

            for (const key of ['width', 'height']) if (attrs.has(key)) svgNumber(attrs.get(key), key);

            rootSeen = true;
            stack.push({ name, inherited: { fill: 'currentColor', stroke: 'none', strokeWidth: 1, opacity: 1, matrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } }, text: '', leaf: false });

            if (selfClosing) {
                stack.pop();
                rootClosed = true;
            }

            continue;
        }

        if (name === 'svg') throw new Error('Nested svg elements are not supported.');

        const parent = stack[stack.length - 1];

        if (!parent) throw new Error('The SVG has content after its root.');
        if (parent.leaf || parent.name === 'text') throw new Error('This SVG element cannot contain other elements.');
        if (name === 'g' && stack.length > MAX_SVG_DEPTH) throw new Error('The SVG groups are nested too deeply.');

        const inherited = style(attrs, parent.inherited);

        if (name === 'g') {
            if (!selfClosing) stack.push({ name, inherited, text: '', leaf: false });

            continue;
        }

        if (name === 'text') {
            if (selfClosing) throw new Error('An SVG text element is empty.');

            stack.push({ name, inherited, text: '', leaf: false, attrs });

            continue;
        }

        shape(name, attrs, inherited);

        if (!selfClosing) stack.push({ name, inherited, text: '', leaf: true });
    }

    if (!rootSeen || stack.length) throw new Error('The SVG is not complete.');

    return validateDiagramSymbol({
        id: metadata.id,
        name: metadata.name,
        description: metadata.description,
        category: metadata.category,
        width,
        height,
        boundary: metadata.boundary ?? 'rectangle',
        graphics,
        ports: metadata.ports
    });
}
