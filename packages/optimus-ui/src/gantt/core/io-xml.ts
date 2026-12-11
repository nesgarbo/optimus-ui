/**
 * A small strict XML reader for the interchange modules: elements, attributes and text into a tree. DTDs, entity declarations and
 * processing instructions other than the XML declaration are rejected, so there are no external entities and nothing is fetched.
 * Pure TypeScript.
 */
import { stop, type Bounds } from './io-util';

export interface XmlElement {
    readonly attrs: Readonly<Record<string, string>>;
    readonly children: XmlElement[];
    /** The local name, without a namespace prefix. */
    readonly name: string;
    /** The namespace URI the element was declared in, or ''. */
    readonly ns: string;
    /** The text directly inside the element, trimmed of nothing. */
    text: string;
}

const NAMED: Readonly<Record<string, string>> = { amp: '&', apos: "'", gt: '>', lt: '<', quot: '"' };

/** Decodes the five predefined entities and numeric references. Any other entity throws: a document cannot define its own. */
export function decodeEntities(text: string): string {
    if (!text.includes('&')) return text;
    return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]*);/g, (_all, name: string) => {
        if (name[0] === '#') {
            const code = name[1] === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
            if (!Number.isInteger(code) || code < 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) stop('xml-malformed', `Invalid character reference &${name};.`);
            return String.fromCodePoint(code);
        }
        const value = NAMED[name];
        if (value === undefined) stop('xml-entity', `The entity &${name}; is not defined. Entities cannot be declared.`);
        return value;
    });
}

const NAME = /^[A-Za-z_][\w.\-:]*$/;

/**
 * Parses an XML document. Throws a diagnostic (`xml-malformed`, `xml-dtd`, `xml-depth`) for anything outside the supported subset.
 */
export function parseXml(source: string, bounds?: Bounds): XmlElement {
    let text = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
    text = text.replace(/^\s*<\?xml[^?]*\?>/, '');
    let at = 0;
    const stack: { element: XmlElement; scopes: Map<string, string> }[] = [];
    let root: XmlElement | null = null;
    const maxDepth = bounds?.maxDepth ?? 64;
    const resolve = (qname: string, scopes: Map<string, string>, attribute: boolean): { local: string; ns: string } => {
        const colon = qname.indexOf(':');
        if (colon < 0) return { local: qname, ns: attribute ? '' : (scopes.get('') ?? '') };
        const prefix = qname.slice(0, colon);
        return { local: qname.slice(colon + 1), ns: scopes.get(prefix) ?? '' };
    };
    while (at < text.length) {
        if (bounds && (at & 0xffff) === 0) bounds.check();
        const open = text.indexOf('<', at);
        if (open < 0) {
            if (text.slice(at).trim() !== '') stop('xml-malformed', 'Text appears outside the root element.');
            break;
        }
        const between = text.slice(at, open);
        if (stack.length) stack[stack.length - 1]!.element.text += decodeEntities(between);
        else if (between.trim() !== '') stop('xml-malformed', 'Text appears outside the root element.');
        if (text.startsWith('<!--', open)) {
            const end = text.indexOf('-->', open + 4);
            if (end < 0) stop('xml-malformed', 'A comment is not closed.');
            at = end + 3;
        } else if (text.startsWith('<![CDATA[', open)) {
            const end = text.indexOf(']]>', open + 9);
            if (end < 0 || !stack.length) stop('xml-malformed', 'A CDATA section is not valid here.');
            stack[stack.length - 1]!.element.text += text.slice(open + 9, end);
            at = end + 3;
        } else if (text.startsWith('<!', open)) {
            stop('xml-dtd', 'Document type declarations and entity declarations are not allowed.');
        } else if (text.startsWith('<?', open)) {
            stop('xml-malformed', 'Processing instructions are not allowed.');
        } else {
            const end = findTagEnd(text, open);
            const tag = text.slice(open + 1, end);
            at = end + 1;
            if (tag[0] === '/') {
                const name = tag.slice(1).trim();
                const top = stack.pop();
                if (!top || (top.element.name !== name.slice(name.indexOf(':') + 1) && top.element.name !== name)) stop('xml-malformed', `The closing tag </${name}> does not match.`);
                continue;
            }
            const selfClose = tag.endsWith('/');
            const body = selfClose ? tag.slice(0, -1) : tag;
            const nameMatch = /^([^\s/>]+)/.exec(body);
            const qname = nameMatch?.[1] ?? '';
            if (!NAME.test(qname)) stop('xml-malformed', `Invalid element name "${qname}".`);
            const raw: [string, string][] = [];
            const rest = body.slice(qname.length);
            const pattern = /\s+([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
            for (const match of rest.matchAll(pattern)) {
                if (!NAME.test(match[1] as string)) stop('xml-malformed', `Invalid attribute name "${match[1]}".`);
                raw.push([match[1] as string, decodeEntities((match[2] ?? match[3]) as string)]);
            }
            if (rest.replace(pattern, '').trim() !== '') stop('xml-malformed', `Malformed attributes in <${qname}>.`);
            const parentScopes = stack.length ? stack[stack.length - 1]!.scopes : new Map<string, string>();
            const scopes = new Map(parentScopes);
            for (const [key, value] of raw) {
                if (key === 'xmlns') scopes.set('', value);
                else if (key.startsWith('xmlns:')) scopes.set(key.slice(6), value);
            }
            const attrs: Record<string, string> = {};
            for (const [key, value] of raw) if (!key.startsWith('xmlns')) attrs[resolve(key, scopes, true).local] = value;
            const { local, ns } = resolve(qname, scopes, false);
            const element: XmlElement = { attrs, children: [], name: local, ns, text: '' };
            if (stack.length) stack[stack.length - 1]!.element.children.push(element);
            else if (root) stop('xml-malformed', 'The document has more than one root element.');
            else root = element;
            if (!selfClose) {
                stack.push({ element, scopes });
                if (stack.length > maxDepth) stop('xml-depth', `The document nests deeper than ${maxDepth} levels.`);
            }
        }
    }
    if (stack.length) stop('xml-malformed', `The element <${stack[stack.length - 1]!.element.name}> is not closed.`);
    if (!root) stop('xml-malformed', 'The document has no root element.');
    return root;
}

function findTagEnd(text: string, open: number): number {
    let quote = '';
    for (let i = open + 1; i < text.length; i++) {
        const char = text[i] as string;
        if (quote) {
            if (char === quote) quote = '';
        } else if (char === '"' || char === "'") quote = char;
        else if (char === '>') return i;
    }
    return stop('xml-malformed', 'A tag is not closed.');
}

/** The first child element with a local name, or undefined. */
export const child = (element: XmlElement | undefined, name: string): XmlElement | undefined => element?.children.find((c) => c.name === name);

/** All child elements with a local name. */
export const childrenOf = (element: XmlElement | undefined, name: string): XmlElement[] => element?.children.filter((c) => c.name === name) ?? [];

/** The text of a child element, or undefined when it is absent. */
export const childText = (element: XmlElement | undefined, name: string): string | undefined => child(element, name)?.text;
