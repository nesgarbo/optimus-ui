/**
 * The formula engine of the spreadsheet: it reads a formula, and works out its value from the cells it names. It needs no
 * library and does not touch the page, so it runs anywhere.
 *
 * @module spreadsheet-formula
 */
import type { SpreadsheetData, SpreadsheetSheet } from '@openng/optimus-ui/types/spreadsheet';
import { findSheet, fromA1 } from './spreadsheet-data';

/** An error value, such as `#DIV/0!`. A formula that reads a cell with an error has the same error. */
export class SheetError {
    constructor(readonly code: string) {}

    toString(): string {
        return this.code;
    }
}

export type SheetValue = string | number | boolean | null | SheetError;

export const DIV0 = new SheetError('#DIV/0!');
export const VALUE = new SheetError('#VALUE!');
export const REF = new SheetError('#REF!');
export const NAME = new SheetError('#NAME?');
export const NUM = new SheetError('#NUM!');
export const NA = new SheetError('#N/A');
export const CIRCULAR = new SheetError('#CIRC!');
export const SYNTAX = new SheetError('#ERROR!');

// -------------------------------------------------------------------------------------------------
// Syntax tree
// -------------------------------------------------------------------------------------------------

type Node =
    | { t: 'num'; v: number }
    | { t: 'str'; v: string }
    | { t: 'bool'; v: boolean }
    | { t: 'ref'; sheet?: string; row: number; col: number }
    | { t: 'range'; sheet?: string; r1: number; c1: number; r2: number; c2: number }
    | { t: 'neg'; a: Node }
    | { t: 'pct'; a: Node }
    | { t: 'bin'; op: string; a: Node; b: Node }
    | { t: 'call'; name: string; args: Node[] };

type Token = { k: 'num' | 'str' | 'name' | 'op' | 'ref'; v: string };

const TOKEN = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|"((?:[^"]|"")*)"|((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?)(?![\w(])|([A-Za-z_][\w.]*)|(<>|<=|>=|[-+*/^&=<>%(),:]))/y;

function tokenize(source: string): Token[] | null {
    const tokens: Token[] = [];
    let at = 0;

    TOKEN.lastIndex = 0;

    while (at < source.length) {
        if (/^\s*$/.test(source.slice(at))) break;

        TOKEN.lastIndex = at;

        const m = TOKEN.exec(source);

        if (!m) return null;

        at = TOKEN.lastIndex;

        if (m[1] !== undefined) tokens.push({ k: 'num', v: m[1] });
        else if (m[2] !== undefined) tokens.push({ k: 'str', v: m[2].replace(/""/g, '"') });
        else if (m[4] !== undefined) tokens.push({ k: 'ref', v: (m[3] ?? '') + m[4] });
        else if (m[5] !== undefined) tokens.push({ k: 'name', v: m[5] });
        else tokens.push({ k: 'op', v: m[6] });
    }

    return tokens;
}

function parseRef(text: string): Node | null {
    let sheet: string | undefined;
    const bang = text.lastIndexOf('!');

    if (bang >= 0) {
        sheet = text.slice(0, bang);

        if (sheet.startsWith("'")) sheet = sheet.slice(1, -1).replace(/''/g, "'");

        text = text.slice(bang + 1);
    }

    const [a, b] = text.split(':');
    const from = fromA1(a);

    if (!from) return null;

    if (b === undefined) return { t: 'ref', sheet, row: from.row, col: from.column };

    const to = fromA1(b);

    if (!to) return null;

    return { t: 'range', sheet, r1: Math.min(from.row, to.row), c1: Math.min(from.column, to.column), r2: Math.max(from.row, to.row), c2: Math.max(from.column, to.column) };
}

/** A recursive descent parser: comparison, then `&`, then `+ -`, then `* /`, then `^`, then the unary minus and `%`. */
class Parser {
    private at = 0;

    constructor(private readonly tokens: Token[]) {}

    parse(): Node | null {
        const node = this.comparison();

        return node && this.at === this.tokens.length ? node : null;
    }

    private peek(): Token | undefined {
        return this.tokens[this.at];
    }

    private isOp(...ops: string[]): boolean {
        const t = this.peek();

        return !!t && t.k === 'op' && ops.includes(t.v);
    }

    private binary(next: () => Node | null, ...ops: string[]): Node | null {
        let left = next();

        while (left && this.isOp(...ops)) {
            const op = this.tokens[this.at++].v;
            const right = next();

            if (!right) return null;

            left = { t: 'bin', op, a: left, b: right };
        }

        return left;
    }

    private comparison = (): Node | null => this.binary(this.concat, '=', '<>', '<', '>', '<=', '>=');
    private concat = (): Node | null => this.binary(this.additive, '&');
    private additive = (): Node | null => this.binary(this.term, '+', '-');
    private term = (): Node | null => this.binary(this.power, '*', '/');
    private power = (): Node | null => this.binary(this.unary, '^');

    private unary = (): Node | null => {
        if (this.isOp('-', '+')) {
            const op = this.tokens[this.at++].v;
            const a = this.unary();

            return a ? (op === '-' ? { t: 'neg', a } : a) : null;
        }

        let node = this.primary();

        while (node && this.isOp('%')) {
            this.at++;
            node = { t: 'pct', a: node };
        }

        return node;
    };

    private primary(): Node | null {
        const token = this.tokens[this.at++];

        if (!token) return null;

        switch (token.k) {
            case 'num':
                return { t: 'num', v: Number(token.v) };
            case 'str':
                return { t: 'str', v: token.v };
            case 'ref':
                return parseRef(token.v);
            case 'name': {
                const upper = token.v.toUpperCase();

                if (!this.isOp('(')) return upper === 'TRUE' || upper === 'FALSE' ? { t: 'bool', v: upper === 'TRUE' } : null;

                this.at++;

                const args: Node[] = [];

                if (this.isOp(')')) this.at++;
                else {
                    for (;;) {
                        const arg = this.comparison();

                        if (!arg) return null;

                        args.push(arg);

                        if (this.isOp(',')) this.at++;
                        else if (this.isOp(')')) {
                            this.at++;
                            break;
                        } else return null;
                    }
                }

                return { t: 'call', name: upper, args };
            }
            default:
                if (token.v === '(') {
                    const inner = this.comparison();

                    if (!inner || !this.isOp(')')) return null;

                    this.at++;

                    return inner;
                }

                return null;
        }
    }
}

const parsed = new Map<string, Node | null>();

/** The tree of a formula, kept so that the same formula in many cells is read once. `null` when it is not valid. */
export function parseFormula(formula: string): Node | null {
    const source = formula.startsWith('=') ? formula.slice(1) : formula;

    if (parsed.has(source)) return parsed.get(source) ?? null;

    const tokens = tokenize(source);
    const tree = tokens ? new Parser(tokens).parse() : null;

    if (parsed.size > 2000) parsed.clear();

    parsed.set(source, tree);

    return tree;
}

// -------------------------------------------------------------------------------------------------
// Values
// -------------------------------------------------------------------------------------------------

const isError = (v: unknown): v is SheetError => v instanceof SheetError;

function toNumber(v: SheetValue): number | SheetError {
    if (isError(v)) return v;
    if (v === null || v === '') return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;

    const n = Number(v.trim());

    return Number.isFinite(n) && v.trim() !== '' ? n : VALUE;
}

function toText(v: SheetValue): string {
    if (v === null) return '';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';

    return String(v);
}

function toBool(v: SheetValue): boolean | SheetError {
    if (isError(v)) return v;
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    if (v === null || v === '') return false;

    const upper = v.toUpperCase();

    return upper === 'TRUE' ? true : upper === 'FALSE' ? false : VALUE;
}

function compare(a: SheetValue, b: SheetValue): number {
    // Numbers come before text, and text before booleans, as in a spreadsheet; an empty cell is 0 or '' as the other side wants.
    const rank = (v: SheetValue) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);

    if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;

    if (rank(a) !== rank(b)) return rank(a) - rank(b);

    if (typeof a === 'string') return a.toLowerCase().localeCompare((b as string).toLowerCase());

    return Number(a) - Number(b);
}

/** What the engine asks of the sheets it is working on. */
export interface FormulaContext {
    /** The value of a cell. A `sheet` that does not exist gives `REF`. */
    cell(sheet: string | undefined, row: number, col: number): SheetValue;
    /** The values of a range, by rows. */
    range(sheet: string | undefined, r1: number, c1: number, r2: number, c2: number): SheetValue[][] | SheetError;
}

type Arg = SheetValue | SheetValue[][];

const isMatrix = (a: Arg): a is SheetValue[][] => Array.isArray(a);

/** All the values in the arguments, flat. Text and empty cells inside a range are skipped, as `SUM` does. */
function numbers(args: Arg[]): number[] | SheetError {
    const out: number[] = [];

    for (const arg of args) {
        if (isMatrix(arg)) {
            for (const row of arg)
                for (const v of row) {
                    if (isError(v)) return v;
                    if (typeof v === 'number') out.push(v);
                }
        } else {
            if (isError(arg)) return arg;
            if (arg === null) continue;

            const n = toNumber(arg);

            if (isError(n)) return n;

            out.push(n);
        }
    }

    return out;
}

function flat(arg: Arg): SheetValue[] {
    return isMatrix(arg) ? arg.flat() : [arg];
}

function scalar(arg: Arg): SheetValue {
    return isMatrix(arg) ? (arg[0]?.[0] ?? null) : arg;
}

/** Whether a cell meets a `COUNTIF` or `SUMIF` criterion: a value, or a comparison such as `>5` or `<>x`. */
function matcher(criterion: SheetValue): (v: SheetValue) => boolean {
    const text = toText(criterion);
    const m = /^(<=|>=|<>|<|>|=)?(.*)$/s.exec(text)!;
    const op = m[1] ?? '=';
    const operandText = typeof criterion === 'number' ? text : m[2];
    const asNumber = operandText.trim() !== '' && Number.isFinite(Number(operandText)) ? Number(operandText) : null;

    return (v) => {
        if (isError(v)) return false;

        const operand: SheetValue = asNumber ?? operandText;

        if (op === '=' && typeof operand === 'string' && operand.includes('*')) {
            return typeof v === 'string' && new RegExp(`^${operand.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`, 'i').test(v);
        }

        if (typeof operand === 'number' && typeof v !== 'number') return op === '<>';
        if (typeof operand === 'string' && typeof v === 'number') return op === '<>';

        const c = compare(v, operand);

        switch (op) {
            case '=':
                return c === 0;
            case '<>':
                return c !== 0;
            case '<':
                return c < 0;
            case '>':
                return c > 0;
            case '<=':
                return c <= 0;
            default:
                return c >= 0;
        }
    };
}

const round = (n: number, digits: number, how: (x: number) => number): number => {
    const f = Math.pow(10, digits);

    return how(n * f) / f;
};

/** Away from zero when the digit is five or more, as a spreadsheet rounds. */
const roundHalfAway = (x: number) => (x < 0 ? -Math.round(-x) : Math.round(x));

type Fn = (args: Arg[]) => SheetValue;

/** A function of one number, or a function of numbers, with the errors of its arguments passed on. */
const math =
    (f: (...n: number[]) => number, min = 1, max = min): Fn =>
    (args) => {
        if (args.length < min || args.length > max) return VALUE;

        const n: number[] = [];

        for (const a of args) {
            const v = toNumber(scalar(a));

            if (isError(v)) return v;

            n.push(v);
        }

        const result = f(...n);

        return Number.isFinite(result) ? result : NUM;
    };

const FUNCTIONS: Record<string, Fn> = {
    SUM: (args) => {
        const n = numbers(args);

        return isError(n) ? n : n.reduce((a, b) => a + b, 0);
    },
    PRODUCT: (args) => {
        const n = numbers(args);

        return isError(n) ? n : n.reduce((a, b) => a * b, 1);
    },
    AVERAGE: (args) => {
        const n = numbers(args);

        return isError(n) ? n : n.length ? n.reduce((a, b) => a + b, 0) / n.length : DIV0;
    },
    MIN: (args) => {
        const n = numbers(args);

        return isError(n) ? n : n.length ? Math.min(...n) : 0;
    },
    MAX: (args) => {
        const n = numbers(args);

        return isError(n) ? n : n.length ? Math.max(...n) : 0;
    },
    MEDIAN: (args) => {
        const n = numbers(args);

        if (isError(n)) return n;
        if (!n.length) return NUM;

        n.sort((a, b) => a - b);

        const mid = n.length >> 1;

        return n.length % 2 ? n[mid] : (n[mid - 1] + n[mid]) / 2;
    },
    COUNT: (args) => args.flatMap(flat).filter((v) => typeof v === 'number').length,
    COUNTA: (args) => args.flatMap(flat).filter((v) => v !== null && v !== '').length,
    COUNTBLANK: (args) => args.flatMap(flat).filter((v) => v === null || v === '').length,
    COUNTIF: (args) => (args.length === 2 ? flat(args[0]).filter(matcher(scalar(args[1]))).length : VALUE),
    SUMIF: (args) => {
        if (args.length < 2 || args.length > 3) return VALUE;

        const test = matcher(scalar(args[1]));
        const keys = flat(args[0]);
        const values = flat(args[2] ?? args[0]);
        let sum = 0;

        keys.forEach((k, i) => {
            if (test(k) && typeof values[i] === 'number') sum += values[i] as number;
        });

        return sum;
    },
    IF: (args) => {
        if (args.length < 2 || args.length > 3) return VALUE;

        const c = toBool(scalar(args[0]));

        if (isError(c)) return c;

        return c ? scalar(args[1]) : args.length === 3 ? scalar(args[2]) : false;
    },
    IFERROR: (args) => (args.length === 2 ? (isError(scalar(args[0])) ? scalar(args[1]) : scalar(args[0])) : VALUE),
    AND: (args) => {
        let result = true;

        for (const v of args.flatMap(flat)) {
            if (v === null) continue;

            const b = toBool(v);

            if (isError(b)) return b;

            result = result && b;
        }

        return result;
    },
    OR: (args) => {
        let result = false;

        for (const v of args.flatMap(flat)) {
            if (v === null) continue;

            const b = toBool(v);

            if (isError(b)) return b;

            result = result || b;
        }

        return result;
    },
    NOT: (args) => {
        if (args.length !== 1) return VALUE;

        const b = toBool(scalar(args[0]));

        return isError(b) ? b : !b;
    },
    ABS: math(Math.abs),
    SQRT: math((n) => (n < 0 ? NaN : Math.sqrt(n))),
    INT: math(Math.floor),
    SIGN: math(Math.sign),
    EXP: math(Math.exp),
    LN: math((n) => (n <= 0 ? NaN : Math.log(n))),
    LOG10: math((n) => (n <= 0 ? NaN : Math.log10(n))),
    PI: math(() => Math.PI, 0),
    POWER: math((a, b) => Math.pow(a, b), 2),
    MOD: (args) => {
        const r = math((a, b) => a - b * Math.floor(a / b), 2)(args);

        return args.length === 2 && toNumber(scalar(args[1])) === 0 ? DIV0 : r;
    },
    ROUND: math((n, d = 0) => round(n, d, roundHalfAway), 1, 2),
    ROUNDUP: math((n, d = 0) => round(n, d, (x) => (x < 0 ? -Math.ceil(-x) : Math.ceil(x))), 1, 2),
    ROUNDDOWN: math((n, d = 0) => round(n, d, Math.trunc), 1, 2),
    FLOOR: math((n, s = 1) => (s === 0 ? NaN : Math.floor(n / s) * s), 1, 2),
    CEILING: math((n, s = 1) => (s === 0 ? NaN : Math.ceil(n / s) * s), 1, 2),
    CONCAT: (args) => {
        const all = args.flatMap(flat);

        return all.find(isError) ?? all.map(toText).join('');
    },
    LEN: (args) => (args.length === 1 ? (isError(scalar(args[0])) ? (scalar(args[0]) as SheetError) : toText(scalar(args[0])).length) : VALUE),
    UPPER: (args) => (args.length === 1 ? toText(scalar(args[0])).toUpperCase() : VALUE),
    LOWER: (args) => (args.length === 1 ? toText(scalar(args[0])).toLowerCase() : VALUE),
    TRIM: (args) => (args.length === 1 ? toText(scalar(args[0])).trim().replace(/\s+/g, ' ') : VALUE),
    LEFT: (args) => {
        const n = args[1] === undefined ? 1 : toNumber(scalar(args[1]));

        return args.length < 1 || args.length > 2 ? VALUE : isError(n) ? n : n < 0 ? VALUE : toText(scalar(args[0])).slice(0, n);
    },
    RIGHT: (args) => {
        const n = args[1] === undefined ? 1 : toNumber(scalar(args[1]));
        const text = toText(scalar(args[0] ?? null));

        return args.length < 1 || args.length > 2 ? VALUE : isError(n) ? n : n < 0 ? VALUE : n === 0 ? '' : text.slice(-n);
    },
    MID: (args) => {
        const start = toNumber(scalar(args[1] ?? null));
        const length = toNumber(scalar(args[2] ?? null));

        if (args.length !== 3) return VALUE;
        if (isError(start)) return start;
        if (isError(length)) return length;

        return start < 1 || length < 0 ? VALUE : toText(scalar(args[0])).substr(start - 1, length);
    },
    TODAY: (args) => (args.length === 0 ? new Date().toISOString().slice(0, 10) : VALUE),
    NA: () => NA
};

FUNCTIONS['CONCATENATE'] = FUNCTIONS['CONCAT'];
FUNCTIONS['LOG'] = FUNCTIONS['LOG10'];

// -------------------------------------------------------------------------------------------------
// Evaluation
// -------------------------------------------------------------------------------------------------

const MAX_RANGE_CELLS = 1_000_000;

function arithmetic(op: string, a: SheetValue, b: SheetValue): SheetValue {
    const x = toNumber(a);
    const y = toNumber(b);

    if (isError(x)) return x;
    if (isError(y)) return y;

    switch (op) {
        case '+':
            return x + y;
        case '-':
            return x - y;
        case '*':
            return x * y;
        case '/':
            return y === 0 ? DIV0 : x / y;
        default: {
            const r = Math.pow(x, y);

            return Number.isFinite(r) ? r : NUM;
        }
    }
}

function evaluate(node: Node, ctx: FormulaContext): Arg {
    switch (node.t) {
        case 'num':
        case 'str':
        case 'bool':
            return node.v;
        case 'ref':
            return ctx.cell(node.sheet, node.row, node.col);
        case 'range': {
            if ((node.r2 - node.r1 + 1) * (node.c2 - node.c1 + 1) > MAX_RANGE_CELLS) return REF;

            return ctx.range(node.sheet, node.r1, node.c1, node.r2, node.c2);
        }
        case 'neg': {
            const n = toNumber(scalar(evaluate(node.a, ctx)));

            return isError(n) ? n : -n;
        }
        case 'pct': {
            const n = toNumber(scalar(evaluate(node.a, ctx)));

            return isError(n) ? n : n / 100;
        }
        case 'bin': {
            const a = scalar(evaluate(node.a, ctx));
            const b = scalar(evaluate(node.b, ctx));

            if (isError(a)) return a;
            if (isError(b)) return b;

            switch (node.op) {
                case '&':
                    return toText(a) + toText(b);
                case '=':
                    return compare(a, b) === 0;
                case '<>':
                    return compare(a, b) !== 0;
                case '<':
                    return compare(a, b) < 0;
                case '>':
                    return compare(a, b) > 0;
                case '<=':
                    return compare(a, b) <= 0;
                case '>=':
                    return compare(a, b) >= 0;
                default:
                    return arithmetic(node.op, a, b);
            }
        }
        case 'call': {
            const fn = FUNCTIONS[node.name];

            if (!fn) return NAME;

            // IF and IFERROR evaluate both branches here; the sheets are small and the functions have no side effects.
            const args = node.args.map((a) => evaluate(a, ctx));

            return fn(args);
        }
    }
}

/** The value of a formula in a context. A formula that is not valid is `#ERROR!`. */
export function evaluateFormula(formula: string, ctx: FormulaContext): SheetValue {
    const tree = parseFormula(formula);

    if (!tree) return SYNTAX;

    return scalar(evaluate(tree, ctx));
}

/** The names of the functions that the engine knows. */
export function formulaFunctions(): string[] {
    return Object.keys(FUNCTIONS).sort();
}

// -------------------------------------------------------------------------------------------------
// A workbook that calculates
// -------------------------------------------------------------------------------------------------

/**
 * The values of the cells of a workbook, with its formulas worked out. A cell is calculated when it is first asked for and
 * the result is kept, so a new `Calculator` is made after each change. A formula that reads itself, even through other cells,
 * is `#CIRC!`.
 */
export class Calculator {
    private readonly cache = new Map<string, SheetValue>();
    private readonly running = new Set<string>();

    constructor(private readonly data: SpreadsheetData | null) {}

    private sheet(name: string | undefined, current: SpreadsheetSheet | null): SpreadsheetSheet | null {
        return name === undefined ? current : findSheet(this.data, name);
    }

    /** The value of a cell: the result for a formula. `sheet` is the sheet it is in. */
    value(sheet: SpreadsheetSheet | null, row: number, col: number): SheetValue {
        const cell = sheet?.cellData?.[row]?.[col];

        if (!cell) return null;

        if (!cell.f) return cell.v === undefined ? null : cell.v;

        const key = `${sheet!.id ?? sheet!.name}!${row},${col}`;

        if (this.cache.has(key)) return this.cache.get(key)!;
        if (this.running.has(key)) return CIRCULAR;

        this.running.add(key);

        let result: SheetValue;

        try {
            result = evaluateFormula(cell.f, {
                cell: (name, r, c) => {
                    const s = this.sheet(name, sheet);

                    return s ? this.value(s, r, c) : REF;
                },
                range: (name, r1, c1, r2, c2) => {
                    const s = this.sheet(name, sheet);

                    if (!s) return REF;

                    const out: SheetValue[][] = [];

                    // A range that reaches past the cells that are filled in is cut where they end.
                    const lastRow = Math.min(
                        r2,
                        Object.keys(s.cellData ?? {}).reduce((m, k) => Math.max(m, Number(k)), -1)
                    );

                    for (let r = r1; r <= lastRow; r++) {
                        const line: SheetValue[] = [];

                        for (let c = c1; c <= c2; c++) line.push(this.value(s, r, c));

                        out.push(line);
                    }

                    return out;
                }
            });
        } finally {
            this.running.delete(key);
        }

        // An error in the middle of a cycle is not kept: the cells that are part of it would show a result that depends on where it began.
        if (result !== CIRCULAR) this.cache.set(key, result);

        return result;
    }
}

// -------------------------------------------------------------------------------------------------
// Moving a formula
// -------------------------------------------------------------------------------------------------

const REFERENCE = /("(?:[^"]|"")*")|((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\w(])/g;

/**
 * The formula as it reads when it is copied by some rows and columns: each reference that is not fixed with `$` moves with it,
 * so `=A1*2` copied one row down is `=A2*2`. A reference that would leave the sheet becomes `#REF!`.
 */
export function shiftFormula(formula: string, rows: number, columns: number): string {
    return formula.replace(REFERENCE, (all, text, sheet, colAbs, letters, rowAbs, digits) => {
        if (text !== undefined) return text;

        const from = fromA1(`${letters}${digits}`);

        if (!from) return all;

        const row = rowAbs ? from.row : from.row + rows;
        const column = colAbs ? from.column : from.column + columns;

        if (row < 0 || column < 0) return '#REF!';

        let name = '';
        let n = column;

        do {
            name = String.fromCharCode(65 + (n % 26)) + name;
            n = Math.floor(n / 26) - 1;
        } while (n >= 0);

        return `${sheet ?? ''}${colAbs}${name}${rowAbs}${row + 1}`;
    });
}
