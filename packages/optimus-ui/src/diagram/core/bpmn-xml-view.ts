/**
 * A tracked view over a parsed XML element for the BPMN reader. It records which attributes and children a handler understood, so everything
 * else can be reported as unsupported (and rejected or omitted, by option) instead of being silently dropped.
 *
 * @module diagram/core/bpmn-xml-view
 */
import { DiagnosticSink, NS_EXT, NS_MODEL, NS_XSI } from './bpmn-xml-common';
import { lookupNamespace, type XmlAttribute, type XmlElement } from './bpmn-xml-parser';

export interface ReadContext {
    sink: DiagnosticSink;
    omit: boolean;
    extensions: boolean;
    targetNamespace: string;
    /** XML ID to element, for every element that declares one. */
    ids: Map<string, XmlElement>;
}

/** The slash path of an element, with the position among same-named siblings: `/definitions[1]/process[1]/userTask[2]`. */
export function pathOf(el: XmlElement): string {
    const parts: string[] = [];

    for (let e: XmlElement | undefined = el; e; e = e.parent) parts.push(`${e.local}[${e.index}]`);

    return `/${parts.reverse().join('/')}`;
}

const TRUE = new Set(['true', '1']);
const FALSE = new Set(['false', '0']);

export class View {
    private readonly usedAttrs = new Set<XmlAttribute>();
    private readonly usedKids = new Set<XmlElement>();
    private textUsed = false;

    constructor(
        readonly el: XmlElement,
        readonly ctx: ReadContext
    ) {}

    get path(): string {
        return pathOf(this.el);
    }

    get name(): string {
        return this.el.local;
    }

    /** An attribute without a namespace. */
    attr(name: string): string | undefined {
        const a = this.el.attrs.find((x) => x.ns === '' && x.local === name);

        if (a) this.usedAttrs.add(a);

        return a?.value;
    }

    /** An attribute in the owned extension namespace, only when extensions are being restored. */
    own(name: string): string | undefined {
        const a = this.el.attrs.find((x) => x.ns === NS_EXT && x.local === name);

        if (!a) return undefined;

        this.usedAttrs.add(a);

        if (!this.ctx.extensions) {
            this.ctx.sink.info('extension-ignored', 'extension', this.path, 'Owned metadata is ignored because extensions are off.');

            return undefined;
        }

        return a.value;
    }

    /** The `xsi:type` local name, consumed. */
    xsiType(): string | undefined {
        const a = this.el.attrs.find((x) => x.ns === NS_XSI && x.local === 'type');

        if (a) this.usedAttrs.add(a);

        return a?.value.split(':').pop();
    }

    bool(name: string): boolean | undefined {
        const v = this.attr(name);

        if (v === undefined) return undefined;

        const t = v.trim();

        if (TRUE.has(t)) return true;

        if (FALSE.has(t)) return false;

        this.ctx.sink.error('invalid-attribute', this.path, `The attribute ${name} is not a boolean.`);

        return undefined;
    }

    int(name: string, min: number, max: number): number | undefined {
        const v = this.attr(name);

        if (v === undefined) return undefined;

        const n = /^\s*[+-]?\d+\s*$/.test(v) ? Number(v) : NaN;

        if (!Number.isInteger(n) || n < min || n > max) {
            this.ctx.sink.error('invalid-attribute', this.path, `The attribute ${name} is not an integer from ${min} to ${max}.`);

            return undefined;
        }

        return n;
    }

    /** Children in the BPMN model namespace with this local name. */
    kids(local: string): View[] {
        const out: View[] = [];

        for (const k of this.el.children) {
            if (k.ns === NS_MODEL && k.local === local) {
                this.usedKids.add(k);
                out.push(new View(k, this.ctx));
            }
        }

        return out;
    }

    /** The only child of this name; a repeated one is reported. */
    kid(local: string): View | undefined {
        const list = this.kids(local);

        if (list.length > 1) this.ctx.sink.error('duplicate-element', list[1].path, `The element ${local} may occur once.`);

        return list[0];
    }

    /** Children in the namespace of this element with these local names, consumed. */
    kidsOf(ns: string, locals: readonly string[]): View[] {
        const out: View[] = [];

        for (const k of this.el.children) {
            if (k.ns === ns && locals.includes(k.local)) {
                this.usedKids.add(k);
                out.push(new View(k, this.ctx));
            }
        }

        return out;
    }

    /** The decoded text, trimmed. Using it makes text an understood part of this element. */
    text(): string {
        this.textUsed = true;

        return this.el.text.trim();
    }

    /** Marks a handled child as understood without reading it. */
    ignore(local: string): void {
        for (const k of this.el.children) if (k.ns === NS_MODEL && k.local === local) this.usedKids.add(k);
    }

    unsupported(path: string, what: string, code = 'unsupported-element'): void {
        if (this.ctx.omit) this.ctx.sink.warn(code, 'loss', path, `${what} is not supported and was omitted.`);
        else this.ctx.sink.error(code, path, `${what} is not supported.`, undefined, 'loss');
    }

    /** Reports everything the handler did not understand. `extensionElements` content is foreign by definition. */
    done(): void {
        for (const a of this.el.attrs) {
            if (this.usedAttrs.has(a) || (a.ns === NS_XSI && a.local !== 'type')) continue;

            if (a.ns === NS_EXT) this.ctx.sink.info('extension-ignored', 'extension', this.path, this.ctx.extensions ? `The owned attribute ${a.local} is not understood here.` : 'Owned metadata is ignored because extensions are off.');
            else this.unsupported(this.path, `The attribute ${a.prefix ? `${a.prefix}:` : ''}${a.local}`, 'unsupported-attribute');
        }

        for (const k of this.el.children) {
            if (this.usedKids.has(k)) continue;

            if (k.ns === NS_MODEL && k.local === 'extensionElements' && !k.children.length) continue;

            this.unsupported(`${this.path}/${k.local}[${k.index}]`, `The element ${k.prefix ? `${k.prefix}:` : ''}${k.local}`);
        }

        if (!this.textUsed && this.el.hasText) this.ctx.sink.error('unexpected-text', this.path, 'The element contains text where only elements are allowed.');
    }

    /** Resolves a QName or IDREF value of this element to an XML ID. IDREF fields reject prefixes; QName prefixes must name the target namespace. */
    ref(value: string | undefined, idref: boolean): string | undefined {
        if (value === undefined) return undefined;

        const v = value.trim();
        const colon = v.indexOf(':');

        if (!v) {
            this.ctx.sink.error('invalid-reference', this.path, 'A reference is empty.');

            return undefined;
        }

        if (colon < 0) return v;

        if (idref) {
            this.ctx.sink.error('invalid-reference', this.path, 'An ID reference cannot carry a namespace prefix.');

            return undefined;
        }

        const ns = lookupNamespace(this.el, v.slice(0, colon));

        if (ns !== this.ctx.targetNamespace) {
            this.ctx.sink.error('invalid-reference', this.path, 'A qualified reference must use the target namespace of this document.');

            return undefined;
        }

        return v.slice(colon + 1);
    }
}
