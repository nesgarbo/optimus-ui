/**
 * Shared parts of the BPMN XML interchange: namespaces, the injective XML ID encoding and the diagnostic collector.
 *
 * @module diagram/core/bpmn-xml-common
 */
import type { DiagramBpmnXmlDiagnostic } from '@openng/optimus-ui/types/diagram';

export const NS_MODEL = 'http://www.omg.org/spec/BPMN/20100524/MODEL';
export const NS_DI = 'http://www.omg.org/spec/BPMN/20100524/DI';
export const NS_DC = 'http://www.omg.org/spec/DD/20100524/DC';
export const NS_DD_DI = 'http://www.omg.org/spec/DD/20100524/DI';
export const NS_XSI = 'http://www.w3.org/2001/XMLSchema-instance';
/** The owned extension namespace. Attributes in it carry identity, presentation and inert descriptors; they never carry the graph. */
export const NS_EXT = 'urn:primeui:diagram:ext';
export const DEFAULT_TARGET_NAMESPACE = 'urn:primeui:diagram:bpmn';

export const HARD = Object.freeze({ bytes: 8 * 1024 * 1024, records: 5000, waypoints: 4096, depth: 64, tokens: 200000, text: 8000000, diagnostics: 1000, pages: 64 });

type Diagnostic = DiagramBpmnXmlDiagnostic;

/** Escapes one component of an XML ID: a letter or digit stays, `_` doubles, `:` is `_c`, anything else is `_u<hex>_`. `undefined` is `_n`. */
function encodeComponent(value: string | undefined): string {
    if (value === undefined) return '_n';

    if (/^[A-Za-z0-9.-]*$/.test(value)) return value;

    let out = '';

    for (const ch of value) {
        if (/[A-Za-z0-9.-]/.test(ch)) out += ch;
        else if (ch === '_') out += '__';
        else if (ch === ':') out += '_c';
        else out += `_u${ch.codePointAt(0)!.toString(16)}_`;
    }

    return out;
}

/**
 * The XML NCName of a `[domain, pageId, ownerId, nativeId]` tuple. Components are escaped and joined with the separator `_s`, which cannot occur
 * inside an escaped component, so two different tuples never share a name. Nothing is sanitized or truncated.
 */
export function diagramBpmnXmlId(domain: string, pageId?: string, ownerId?: string, nativeId?: string): string {
    return `pui${[domain, pageId, ownerId, nativeId].map((c) => `_s${encodeComponent(c)}`).join('')}`;
}

/** Collects diagnostics, aggregating identical notices and saturating at a distinct ceiling. */
export class DiagnosticSink {
    private readonly byKey = new Map<string, Diagnostic>();
    saturated = false;
    errors = 0;

    constructor(private readonly max: number) {}

    get list(): Diagnostic[] {
        return [...this.byKey.values()];
    }

    add(severity: Diagnostic['severity'], code: string, representation: Diagnostic['representation'], path: string, message: string, id?: string): void {
        if (severity === 'error') this.errors++;

        const key = `${severity}\u0000${code}\u0000${representation}\u0000${message}`;
        const known = this.byKey.get(key);

        if (known) {
            known.occurrences = (known.occurrences ?? 1) + 1;

            return;
        }

        if (this.byKey.size >= this.max) {
            this.saturated = true;

            return;
        }

        this.byKey.set(key, { severity, code, path, ...(id !== undefined ? { id } : {}), message, representation });
    }

    error(code: string, path: string, message: string, id?: string, representation: Diagnostic['representation'] = 'standard'): void {
        this.add('error', code, representation, path, message, id);
    }

    warn(code: string, representation: Diagnostic['representation'], path: string, message: string, id?: string): void {
        this.add('warning', code, representation, path, message, id);
    }

    info(code: string, representation: Diagnostic['representation'], path: string, message: string, id?: string): void {
        this.add('info', code, representation, path, message, id);
    }

    /** The list a failed result carries; a saturated sink also says so. */
    failure(): Diagnostic[] {
        const list = this.list;

        if (this.saturated) {
            list.push({ severity: 'error', code: 'diagnostics-saturated', path: '', message: 'Too many distinct diagnostics; the result was rejected.', representation: 'incomplete' });
        }

        return list;
    }
}

/** A positive integer option clamped to its hard maximum, or `undefined` for an unusable value. */
export function limitOption(value: unknown, fallback: number, hard: number): number | undefined {
    if (value === undefined) return Math.min(fallback, hard);

    return typeof value === 'number' && Number.isInteger(value) && value >= 1 ? Math.min(value, hard) : undefined;
}
