import type { DataGridPassThroughAttributes, DataGridPassThroughMergeOptions, DataGridPassThroughType } from './datagrid-context';

/** An entry of a `pt`: an object, a string of classes, or a function of the part that returns either. */
export type DataGridPassThroughEntry = DataGridPassThroughType;

/** Attributes a pass-through never writes: the grid and assistive technology rely on them. */
const RESERVED = new Set(['role', 'tabindex', 'data-part', 'data-scope']);
const FORM_ATTRIBUTES = new Set(['form', 'formaction', 'formmethod', 'formenctype', 'formtarget', 'formnovalidate', 'popovertarget', 'popovertargetaction', 'command', 'commandfor']);
const CONTENT_SETTERS = new Set(['innerhtml', 'outerhtml', 'textcontent', 'innertext', 'outertext', 'dangerouslysetinnerhtml', 'children']);
const URL_ATTRIBUTES = new Set(['src', 'href', 'srcdoc', 'srcset', 'background', 'action', 'poster', 'xlink:href', 'data']);

function isAbsoluteUrl(value: string): boolean {
    return /^\s*(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value) && !/^\s*data:/i.test(value);
}

function unsafeUrlValue(value: string): boolean {
    const trimmed = value.replace(/[\u0000- ]/g, '').toLowerCase();
    if (trimmed.startsWith('javascript:') || trimmed.startsWith('vbscript:')) return true;
    return /^\s*(?:https?:|\/\/)/i.test(value);
}

/** Whether a style value could load something: an `@import`, an absolute URL in a function that fetches, or a quoted absolute URL. */
export function dataGridUnsafeStyleValue(value: string): boolean {
    if (/@import/i.test(value)) return true;
    if (/(?:url|src|image|image-set|cross-fade)\(\s*['"]?\s*(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value) && !/url\(\s*['"]?\s*data:/i.test(value)) return true;
    if (/(?:var|attr|env|inherit)\([^)]*(?:url|src|image|image-set|cross-fade)\(/i.test(value)) return true;
    if (/['"]\s*(?:[a-z][a-z0-9+.-]*:|\/\/)[^'"]*['"]/i.test(value) && !/['"]\s*data:/i.test(value)) return true;
    return false;
}

/** Whether a pass-through may write the attribute: names that are valid, not reserved, not a way to run script or send a form. */
export function dataGridAttributeAllowed(name: string, value: unknown): boolean {
    if (!/^[A-Za-z_:][\w:.-]*$/.test(name)) return false;
    const lower = name.toLowerCase();
    if (RESERVED.has(lower) || FORM_ATTRIBUTES.has(lower) || CONTENT_SETTERS.has(lower)) return false;
    if (lower === 'srcdoc') return false;
    if (lower.startsWith('on')) return typeof value === 'function';
    if (typeof value === 'string' && URL_ATTRIBUTES.has(lower)) {
        if (lower === 'srcset') return !value.split(',').some((part) => unsafeUrlValue(part.trim().split(/\s+/)[0] ?? ''));
        if (lower === 'background') return !isAbsoluteUrl(value);
        return !/^\s*(?:javascript|vbscript):/i.test(value.replace(/[\u0000- ]/g, ''));
    }
    return true;
}

export function dataGridClassList(value: unknown): string[] {
    if (!value) return [];
    if (typeof value === 'string') return value.split(/\s+/).filter(Boolean);
    if (Array.isArray(value)) return value.flatMap((v) => dataGridClassList(v));
    if (typeof value === 'object')
        return Object.entries(value as Record<string, unknown>)
            .filter(([, on]) => on)
            .map(([name]) => name);
    return [];
}

/** Reads one entry as attributes: a string is a class list, a function is called with the part. */
export function dataGridResolveEntry(entry: DataGridPassThroughEntry, instance: unknown): DataGridPassThroughAttributes {
    const value = typeof entry === 'function' ? entry({ instance }) : entry;
    if (value === null || value === undefined) return {};
    if (typeof value === 'string') return { class: value };
    return value;
}

function classesOf(attributes: DataGridPassThroughAttributes): string[] {
    return [...dataGridClassList(attributes.class), ...dataGridClassList(attributes['className'])];
}

function styleEntries(style: DataGridPassThroughAttributes['style']): Array<[string, string]> {
    const result: Array<[string, string]> = [];
    if (!style) return result;
    if (typeof style === 'string') {
        for (const chunk of style.split(';')) {
            const at = chunk.indexOf(':');
            if (at < 0) continue;
            const name = chunk.slice(0, at).trim();
            const value = chunk.slice(at + 1).trim();
            if (name && value) result.push([name, value]);
        }
        return result;
    }
    for (const [key, value] of Object.entries(style)) {
        if (value === null || value === undefined || value === '') continue;
        result.push([key.startsWith('--') ? key : key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), String(value)]);
    }
    return result;
}

/** Combines the entry of the root with the part's own: the own value wins and classes add together, unless the options say otherwise. */
export function dataGridMergePassThrough(inherited: DataGridPassThroughAttributes, own: DataGridPassThroughAttributes | undefined, options: DataGridPassThroughMergeOptions): DataGridPassThroughAttributes {
    if (!own) return inherited;
    if (options.mergeSections === false) return own;
    const merge = options.mergeProps;
    if (typeof merge === 'function') {
        const result = merge(inherited, own);
        if (result === null || result === undefined) return {};
        return typeof result === 'string' ? { class: result } : result;
    }
    const { class: ownClass, className: ownClassName, style: ownStyle, ...ownRest } = own as DataGridPassThroughAttributes & { className?: unknown };
    const { class: inheritedClass, className: inheritedClassName, style: inheritedStyle, ...inheritedRest } = inherited as DataGridPassThroughAttributes & { className?: unknown };
    const merged: DataGridPassThroughAttributes = { ...inheritedRest, ...ownRest };
    if (merge === false) {
        merged.class = [...dataGridClassList(ownClass), ...dataGridClassList(ownClassName)];
        if (ownStyle !== undefined) merged.style = ownStyle;
        else if (inheritedStyle !== undefined && ownClass === undefined) merged.style = inheritedStyle;
        return merged;
    }
    merged.class = [...dataGridClassList(inheritedClass), ...dataGridClassList(inheritedClassName), ...dataGridClassList(ownClass), ...dataGridClassList(ownClassName)];
    const style = [...styleEntries(inheritedStyle), ...styleEntries(ownStyle)];
    if (style.length) merged.style = Object.fromEntries(style);
    return merged;
}

/** Writes pass-through attributes on an element and takes away what an earlier value wrote that the next one leaves out. */
export class DataGridPassThroughWriter {
    #attributes = new Set<string>();
    #classes: string[] = [];
    #styles = new Set<string>();
    #listeners: Array<[string, EventListener]> = [];

    constructor(private readonly element: HTMLElement) {}

    get active(): boolean {
        return this.#attributes.size > 0 || this.#classes.length > 0 || this.#styles.size > 0 || this.#listeners.length > 0;
    }

    write(attributes: DataGridPassThroughAttributes): void {
        const element = this.element;
        this.clear();
        for (const [name, value] of Object.entries(attributes)) {
            if (name === 'class' || name === 'className') {
                for (const c of dataGridClassList(value)) {
                    if (!element.classList.contains(c)) {
                        element.classList.add(c);
                        this.#classes.push(c);
                    }
                }
            } else if (name === 'style') {
                for (const [property, v] of styleEntries(value as DataGridPassThroughAttributes['style'])) {
                    if (dataGridUnsafeStyleValue(v)) continue;
                    element.style.setProperty(property, v);
                    this.#styles.add(property);
                }
            } else if (/^on/i.test(name) && typeof value === 'function') {
                if (!dataGridAttributeAllowed(name, value)) continue;
                const type = name.slice(2).toLowerCase();
                // Capture runs it before the listeners of the grid, so `preventDefault()` there stops the grid's action.
                element.addEventListener(type, value as EventListener, true);
                this.#listeners.push([type, value as EventListener]);
            } else if (value === null || value === undefined || value === false) {
                continue;
            } else if (typeof value === 'function' || /^on/i.test(name) || !dataGridAttributeAllowed(name, value)) {
                continue;
            } else {
                element.setAttribute(name, value === true ? '' : String(value));
                this.#attributes.add(name);
            }
        }
    }

    clear(): void {
        const element = this.element;
        for (const name of this.#attributes) element.removeAttribute(name);
        for (const name of this.#classes) element.classList.remove(name);
        for (const name of this.#styles) element.style.removeProperty(name);
        for (const [type, listener] of this.#listeners) element.removeEventListener(type, listener, true);
        this.#attributes.clear();
        this.#classes = [];
        this.#styles.clear();
        this.#listeners = [];
    }
}

/** The classes of an entry, for tests and for the parts that only need the class list. */
export function dataGridEntryClasses(entry: DataGridPassThroughAttributes): string[] {
    return classesOf(entry);
}
