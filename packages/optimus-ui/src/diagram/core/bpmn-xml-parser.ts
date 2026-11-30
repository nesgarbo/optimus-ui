/**
 * A small first-party XML 1.0 parser with namespaces. It is DOM-free and dependency-free, never fetches anything and rejects what a descriptive
 * interchange does not need: DTDs, custom or external entities, characters outside the XML character set, illegal namespace bindings and duplicate
 * expanded attribute names. Processing instructions are inert; they are only counted.
 *
 * @module diagram/core/bpmn-xml-parser
 */

export const XML_NS = 'http://www.w3.org/XML/1998/namespace';
export const XMLNS_NS = 'http://www.w3.org/2000/xmlns/';

export interface XmlLimits {
    maxBytes: number;
    maxDepth: number;
    maxTokens: number;
    maxText: number;
}

export interface XmlAttribute {
    ns: string;
    local: string;
    prefix: string;
    value: string;
}

export interface XmlElement {
    ns: string;
    local: string;
    prefix: string;
    attrs: XmlAttribute[];
    children: XmlElement[];
    /** The decoded text and CDATA that sit directly in this element, concatenated. */
    text: string;
    /** Whether any non-whitespace text sits directly in this element. */
    hasText: boolean;
    parent?: XmlElement;
    /** 1-based position among the siblings with the same expanded name. */
    index: number;
    /** Namespace declarations made on this element: prefix (`''` is the default namespace) to URI. */
    decls?: Map<string, string>;
}

export interface XmlDocument {
    root: XmlElement;
    processingInstructions: number;
    tokens: number;
}

export type XmlErrorCode = 'syntax' | 'dtd' | 'entity' | 'character' | 'namespace' | 'duplicate-attribute' | 'limit-bytes' | 'limit-depth' | 'limit-tokens' | 'limit-text' | 'encoding';

export class XmlError extends Error {
    constructor(
        readonly code: XmlErrorCode,
        message: string,
        readonly offset = 0
    ) {
        super(message);
    }
}

const START = 'A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\u{10000}-\\u{EFFFF}';
const NAME_CHARS = `${START}\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040`;
const NCNAME = `[${START}][${NAME_CHARS}]*`;
// eslint-disable-next-line no-misleading-character-class
const QNAME = new RegExp(`^(?:(${NCNAME}):)?(${NCNAME})$`, 'u');
// eslint-disable-next-line no-misleading-character-class
const NCNAME_ONLY = new RegExp(`^${NCNAME}$`, 'u');
const RAW_NAME = /[^\s/>=<"'&]+/y;
const SPACE = /[ \t\n]*/y;
const PREDEFINED: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
// eslint-disable-next-line no-control-regex
const BAD_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/;
const PAIRS = /[\uD800-\uDBFF][\uDC00-\uDFFF]/g;
const LONE = /[\uD800-\uDFFF]/;

/** Whether `value` is an XML NCName: a name without a colon. */
export const isNCName = (value: string): boolean => NCNAME_ONLY.test(value);

/** The UTF-8 length of a string, without allocating. */
export function utf8Length(text: string): number {
    let n = 0;

    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);

        if (c < 0x80) n += 1;
        else if (c < 0x800) n += 2;
        else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length && (text.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
            n += 4;
            i++;
        } else n += 3;
    }

    return n;
}

const validCodePoint = (cp: number): boolean => cp === 0x9 || cp === 0xa || cp === 0xd || (cp >= 0x20 && cp <= 0xd7ff) || (cp >= 0xe000 && cp <= 0xfffd) || (cp >= 0x10000 && cp <= 0x10ffff);

/** Position of an offset as `line:column`, for messages. */
export function xmlPosition(text: string, offset: number): string {
    let line = 1;
    let last = -1;

    for (let i = 0; i < offset && i < text.length; i++) {
        if (text.charCodeAt(i) === 10) {
            line++;
            last = i;
        }
    }

    return `${line}:${offset - last}`;
}

/** The namespace a prefix is bound to in the scope of `el`, or `undefined`. `''` asks for the default namespace. */
export function lookupNamespace(el: XmlElement | undefined, prefix: string): string | undefined {
    if (prefix === 'xml') return XML_NS;

    for (let e = el; e; e = e.parent) {
        const uri = e.decls?.get(prefix);

        if (uri !== undefined) return uri || (prefix === '' ? '' : undefined);
    }

    return undefined;
}

class Parser {
    pos = 0;
    tokens = 0;
    text = 0;
    pis = 0;

    constructor(
        readonly s: string,
        readonly limits: XmlLimits
    ) {}

    fail(code: XmlErrorCode, message: string, at = this.pos): never {
        throw new XmlError(code, `${message} (${xmlPosition(this.s, at)})`, at);
    }

    token(): void {
        if (++this.tokens > this.limits.maxTokens) this.fail('limit-tokens', 'The document has too many markup tokens.');
    }

    chars(n: number): void {
        this.text += n;

        if (this.text > this.limits.maxText) this.fail('limit-text', 'The document has too much text.');
    }

    ws(): boolean {
        SPACE.lastIndex = this.pos;
        SPACE.exec(this.s);
        const moved = SPACE.lastIndex > this.pos;

        this.pos = SPACE.lastIndex;

        return moved;
    }

    startsWith(literal: string): boolean {
        return this.s.startsWith(literal, this.pos);
    }

    until(literal: string, what: string): string {
        const end = this.s.indexOf(literal, this.pos);

        if (end < 0) this.fail('syntax', `Unterminated ${what}.`);

        const out = this.s.slice(this.pos, end);

        this.pos = end + literal.length;

        return out;
    }

    name(): string {
        RAW_NAME.lastIndex = this.pos;
        const m = RAW_NAME.exec(this.s);

        if (!m) this.fail('syntax', 'A name was expected.');

        this.pos = RAW_NAME.lastIndex;

        return m[0];
    }

    decode(raw: string, at: number): string {
        if (raw.indexOf('&') < 0) return raw;

        const pattern = /&(#x[0-9A-Fa-f]+|#[0-9]+|[A-Za-z_:][^;&\s<]*);/g;
        let out = '';
        let last = 0;

        for (let m = pattern.exec(raw); m; m = pattern.exec(raw)) {
            const gap = raw.slice(last, m.index);

            if (gap.indexOf('&') >= 0) this.fail('syntax', 'A bare ampersand is not allowed.', at);

            this.token();

            const body = m[1];
            let value: string | undefined;

            if (body[0] === '#') {
                const cp = body[1] === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);

                if (!Number.isFinite(cp) || !validCodePoint(cp)) this.fail('character', 'A character reference names a character outside the XML character set.', at);

                value = String.fromCodePoint(cp);
            } else value = PREDEFINED[body];

            if (value === undefined) this.fail('entity', 'Only the five predefined entities and numeric references are allowed; custom and external entities are rejected.', at);

            out += gap + value;
            last = m.index + m[0].length;
        }

        const tail = raw.slice(last);

        if (tail.indexOf('&') >= 0) this.fail('syntax', 'A bare ampersand is not allowed.', at);

        return out + tail;
    }
}

function parseAttributes(p: Parser, raw: string, selfClosing: { value: boolean }): { name: string; value: string }[] {
    const out: { name: string; value: string }[] = [];

    for (;;) {
        const spaced = p.ws();
        const c = p.s[p.pos];

        if (c === '>' || (c === '/' && p.s[p.pos + 1] === '>')) {
            if (c === '/') {
                selfClosing.value = true;
                p.pos += 2;
            } else p.pos++;

            return out;
        }

        if (c === undefined) p.fail('syntax', `Unterminated start tag <${raw}.`);

        if (!spaced) p.fail('syntax', 'Attributes must be separated by white space.');

        const name = p.name();

        p.ws();

        if (p.s[p.pos] !== '=') p.fail('syntax', `Attribute ${name} has no value.`);

        p.pos++;
        p.ws();

        const quote = p.s[p.pos];

        if (quote !== '"' && quote !== "'") p.fail('syntax', 'An attribute value must be quoted.');

        p.pos++;

        const start = p.pos;
        const end = p.s.indexOf(quote, p.pos);

        if (end < 0) p.fail('syntax', 'Unterminated attribute value.');

        const rawValue = p.s.slice(start, end);

        if (rawValue.indexOf('<') >= 0) p.fail('syntax', 'An attribute value cannot contain "<".', start);

        p.pos = end + 1;
        p.token();

        const value = p.decode(rawValue.replace(/[\t\n]/g, ' '), start);

        p.chars(value.length);
        out.push({ name, value });
    }
}

function splitName(p: Parser, raw: string): { prefix: string; local: string } {
    const m = QNAME.exec(raw);

    if (!m) p.fail('syntax', `${raw.slice(0, 40)} is not a valid XML name.`);

    return { prefix: m[1] ?? '', local: m[2] };
}

function bindNamespaces(p: Parser, el: XmlElement, parent: XmlElement | undefined, rawAttrs: { name: string; value: string }[]): { name: string; value: string }[] {
    const rest: { name: string; value: string }[] = [];

    for (const a of rawAttrs) {
        if (a.name !== 'xmlns' && !a.name.startsWith('xmlns:')) {
            rest.push(a);
            continue;
        }

        const prefix = a.name === 'xmlns' ? '' : a.name.slice(6);

        if (prefix !== '' && !NCNAME_ONLY.test(prefix)) p.fail('namespace', 'A namespace prefix is not a valid name.');

        if (prefix === 'xmlns') p.fail('namespace', 'The xmlns prefix cannot be declared.');

        if (prefix === 'xml' ? a.value !== XML_NS : a.value === XML_NS) p.fail('namespace', 'The xml namespace and prefix are reserved for each other.');

        if (a.value === XMLNS_NS) p.fail('namespace', 'The xmlns namespace cannot be bound.');

        if (prefix !== '' && a.value === '') p.fail('namespace', 'A prefix cannot be unbound.');

        if (a.value.length > 2048) p.fail('namespace', 'A namespace URI is too long.');

        if (!el.decls) el.decls = new Map();

        if (el.decls.has(prefix)) p.fail('duplicate-attribute', 'A namespace is declared twice on one element.');

        el.decls.set(prefix, a.value);
    }

    void parent;

    return rest;
}

function openElement(p: Parser, raw: string, rawAttrs: { name: string; value: string }[], parent: XmlElement | undefined): XmlElement {
    const { prefix, local } = splitName(p, raw);
    const el: XmlElement = { ns: '', local, prefix, attrs: [], children: [], text: '', hasText: false, index: 1 };

    if (parent) el.parent = parent;

    const rest = bindNamespaces(p, el, parent, rawAttrs);

    if (prefix === 'xmlns') p.fail('namespace', 'An element cannot use the xmlns prefix.');

    const ns = lookupNamespace(el, prefix);

    if (ns === undefined && prefix !== '') p.fail('namespace', `The prefix ${prefix} is not bound.`);

    el.ns = ns ?? '';

    const seen = new Set<string>();

    for (const a of rest) {
        const q = splitName(p, a.name);
        const ans = q.prefix === '' ? '' : lookupNamespace(el, q.prefix);

        if (ans === undefined) p.fail('namespace', `The prefix ${q.prefix} is not bound.`);

        const key = `${ans}\u0000${q.local}`;

        if (seen.has(key)) p.fail('duplicate-attribute', `The attribute ${a.name} is repeated.`);

        seen.add(key);
        el.attrs.push({ ns: ans, local: q.local, prefix: q.prefix, value: a.value });
    }

    if (parent) {
        let n = 1;

        for (const sib of parent.children) if (sib.ns === el.ns && sib.local === el.local) n++;

        el.index = n;
        parent.children.push(el);
    }

    return el;
}

function prolog(p: Parser): void {
    if (!p.s.startsWith('<?xml', 0) || !/[ \t\n]/.test(p.s[5] ?? '')) return;

    const end = p.s.indexOf('?>');

    if (end < 0) p.fail('syntax', 'Unterminated XML declaration.', 0);

    const decl = p.s.slice(5, end);
    const m = /^[ \t\n]+version[ \t\n]*=[ \t\n]*(?:"([^"]*)"|'([^']*)')(?:[ \t\n]+encoding[ \t\n]*=[ \t\n]*(?:"([^"]*)"|'([^']*)'))?(?:[ \t\n]+standalone[ \t\n]*=[ \t\n]*(?:"(yes|no)"|'(yes|no)'))?[ \t\n]*$/.exec(decl);

    if (!m) p.fail('syntax', 'The XML declaration is not well formed.', 0);

    if ((m[1] ?? m[2]) !== '1.0') p.fail('syntax', 'Only XML 1.0 is supported.', 0);

    const encoding = (m[3] ?? m[4] ?? 'UTF-8').toLowerCase();

    if (encoding !== 'utf-8' && encoding !== 'utf-16') p.fail('encoding', 'Only UTF-8 and UTF-16 documents are supported.', 0);

    p.pos = end + 2;
    p.token();
}

function processingInstruction(p: Parser): void {
    p.pos += 2;

    const target = p.name();

    if (!isNCName(target) || target.toLowerCase() === 'xml') p.fail('syntax', 'A processing instruction target is not valid.');

    const body = p.until('?>', 'processing instruction');

    if (body !== '' && !/^[ \t\n]/.test(body)) p.fail('syntax', 'A processing instruction target must be followed by white space.');

    p.token();
    p.pis++;
}

function comment(p: Parser): void {
    p.pos += 4;

    const body = p.until('-->', 'comment');

    if (body.indexOf('--') >= 0 || body.endsWith('-')) p.fail('syntax', 'A comment cannot contain "--".');

    p.token();
}

/** Parses a document. Throws {@link XmlError}; the parsed tree is only returned for a well-formed, within-limits document. */
export function parseXml(input: string, limits: XmlLimits): XmlDocument {
    if (utf8Length(input) > limits.maxBytes) throw new XmlError('limit-bytes', 'The document exceeds the byte ceiling.');

    let s = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;

    if (BAD_CONTROL.test(s) || LONE.test(s.replace(PAIRS, ''))) {
        const at = s.search(BAD_CONTROL);

        throw new XmlError('character', 'The document contains a character outside the XML character set.', Math.max(0, at));
    }

    s = s.replace(/\r\n?/g, '\n');

    const p = new Parser(s, limits);
    const stack: { el: XmlElement; raw: string }[] = [];
    let root: XmlElement | undefined;
    let text = '';
    const flush = () => {
        const top = stack[stack.length - 1];

        if (top && text) {
            top.el.text += text;
            top.el.hasText ||= /[^ \t\n]/.test(text);
        }

        text = '';
    };

    prolog(p);

    while (p.pos < s.length) {
        if (s.charCodeAt(p.pos) !== 60) {
            const next = s.indexOf('<', p.pos);
            const end = next < 0 ? s.length : next;
            const raw = s.slice(p.pos, end);

            if (raw.indexOf(']]>') >= 0) p.fail('syntax', 'The sequence "]]>" cannot appear in text.');

            if (!stack.length) {
                if (/[^ \t\n]/.test(raw)) p.fail('syntax', 'Text outside the root element.');
            } else {
                const decoded = p.decode(raw, p.pos);

                p.chars(decoded.length);
                text += decoded;
            }

            p.pos = end;
            continue;
        }

        if (p.startsWith('<!--')) {
            comment(p);
        } else if (p.startsWith('<![CDATA[')) {
            if (!stack.length) p.fail('syntax', 'CDATA outside the root element.');

            p.pos += 9;
            const body = p.until(']]>', 'CDATA section');

            p.token();
            p.chars(body.length);
            text += body;
        } else if (p.startsWith('<!')) {
            p.fail(p.startsWith('<!DOCTYPE') ? 'dtd' : 'syntax', p.startsWith('<!DOCTYPE') ? 'A document type declaration is not allowed.' : 'Unsupported markup declaration.');
        } else if (p.startsWith('<?')) {
            processingInstruction(p);
        } else if (p.startsWith('</')) {
            flush();
            p.pos += 2;

            const raw = p.name();
            const top = stack.pop();

            if (!top || top.raw !== raw) p.fail('syntax', `The end tag </${raw}> does not match.`);

            p.ws();

            if (p.s[p.pos] !== '>') p.fail('syntax', 'An end tag must close with ">".');

            p.pos++;
            p.token();
        } else {
            flush();
            p.pos++;

            if (root && !stack.length) p.fail('syntax', 'A document has one root element.');

            const raw = p.name();
            const closing = { value: false };
            const attrs = parseAttributes(p, raw, closing);

            p.token();

            if (stack.length + 1 > limits.maxDepth) p.fail('limit-depth', 'The document is nested too deeply.');

            const el = openElement(p, raw, attrs, stack[stack.length - 1]?.el);

            root ??= el;

            if (!closing.value) stack.push({ el, raw });
        }
    }

    flush();

    if (stack.length) p.fail('syntax', `The element <${stack[stack.length - 1].raw}> is not closed.`);

    if (!root) throw new XmlError('syntax', 'The document has no root element.');

    return { root, processingInstructions: p.pis, tokens: p.tokens };
}
