import type { Decoration, DecorationAttrs } from './decorations';
import type { Mark, Node } from './model';
import type { DOMOutputSpec } from './schema';
import { BreakDesc, CLEAN, CONTENT_DIRTY, DocDesc, MarkDesc, NodeDesc, TextDesc, ViewDesc, WidgetDesc } from './view-desc';
import type { MergedAttrs, OuterState, RDeco } from './view-desc';
import type { EditorView, NodeView } from './view';

type DOMNode = globalThis.Node;

export const TRAILING_BREAK_CLASS = 'p-text-editor-trailing-break';
export const IGNORE_ATTR = 'data-p-ignore';

/* ---- items: what the next render has to look like ------------------------------------------- */

export interface NodeItem {
    kind: 'node';
    node: Node;
    outer: readonly Decoration[];
    inner: readonly RDeco[];
}

export interface TextItem {
    kind: 'text';
    node: Node;
    outer: readonly Decoration[];
}

export interface WidgetItem {
    kind: 'widget';
    deco: Decoration;
}

export interface MarkItem {
    kind: 'mark';
    mark: Mark;
    children: Item[];
}

export interface BreakItem {
    kind: 'break';
}

export type Item = NodeItem | TextItem | WidgetItem | MarkItem | BreakItem;

interface Flat {
    item: NodeItem | TextItem | WidgetItem;
    marks: readonly Mark[];
}

const NO_DECOS: readonly Decoration[] = [];
const NO_RDECOS: readonly RDeco[] = [];
const NO_MARKS: readonly Mark[] = [];

/* ---- decoration comparison ------------------------------------------------------------------ */

function sameAttrs(a: DecorationAttrs | null, b: DecorationAttrs | null): boolean {
    if (a === b) return true;

    if (!a || !b) return false;

    const keysA = Object.keys(a);

    if (keysA.length !== Object.keys(b).length) return false;

    for (const key of keysA) if (a[key] !== b[key]) return false;

    return true;
}

export function sameWidget(a: Decoration, b: Decoration): boolean {
    if (a.side !== b.side) return false;

    const keyA = a.spec['key'];
    const keyB = b.spec['key'];

    if (keyA != null || keyB != null) return keyA === keyB;

    return a.widget === b.widget;
}

export function sameDeco(a: Decoration, b: Decoration): boolean {
    if (a === b) return true;

    if (a.type !== b.type) return false;

    return a.type === 'widget' ? sameWidget(a, b) : sameAttrs(a.attrs, b.attrs);
}

export function sameDecoList(a: readonly Decoration[], b: readonly Decoration[]): boolean {
    if (a === b) return true;

    if (a.length !== b.length) return false;

    for (let i = 0; i < a.length; i++) if (!sameDeco(a[i], b[i])) return false;

    return true;
}

export function sameRDecos(a: readonly RDeco[], b: readonly RDeco[]): boolean {
    if (a === b) return true;

    if (a.length !== b.length) return false;

    for (let i = 0; i < a.length; i++) if (a[i].from !== b[i].from || a[i].to !== b[i].to || !sameDeco(a[i].deco, b[i].deco)) return false;

    return true;
}

export function sameAbsoluteDecos(a: readonly Decoration[], b: readonly Decoration[]): boolean {
    if (a.length !== b.length) return false;

    for (let i = 0; i < a.length; i++) if (a[i].from !== b[i].from || a[i].to !== b[i].to || !sameDeco(a[i], b[i])) return false;

    return true;
}

/* ---- building items ------------------------------------------------------------------------- */

function markList(node: Node): readonly Mark[] {
    const marks = node.marks;

    if (!marks.length) return NO_MARKS;

    return marks.every((mark) => mark.type.spec.toDOM) ? marks : marks.filter((mark) => mark.type.spec.toDOM);
}

function groupMarks(flat: Flat[]): Item[] {
    const root: Item[] = [];
    const stack: MarkItem[] = [];

    for (const { item, marks } of flat) {
        let keep = 0;

        while (keep < stack.length && keep < marks.length && stack[keep].mark.eq(marks[keep]) && marks[keep].type.spec.spanning !== false) keep++;

        stack.length = keep;

        for (let i = keep; i < marks.length; i++) {
            const wrapper: MarkItem = { kind: 'mark', mark: marks[i], children: [] };

            (stack.length ? stack[stack.length - 1].children : root).push(wrapper);
            stack.push(wrapper);
        }

        (stack.length ? stack[stack.length - 1].children : root).push(item);
    }

    return root;
}

function finish(parent: Node, flat: Flat[]): Item[] {
    const items: Item[] = parent.inlineContent ? groupMarks(flat) : flat.map((entry) => entry.item);
    const last = parent.lastChild;

    if (parent.isTextblock && (!last || !last.isText)) items.push({ kind: 'break' });

    return items;
}

function bySide(a: RDeco, b: RDeco): number {
    return a.deco.side - b.deco.side;
}

/**
 * The list of things a node's content has to render as: its children, split at the edges of inline
 * decorations, widgets between them, the marks grouped into wrappers.
 */
export function buildItems(parent: Node, decos: readonly RDeco[]): Item[] {
    const kids = parent.content.content;
    const n = kids.length;
    const flat: Flat[] = [];

    if (!decos.length) {
        for (const kid of kids) {
            flat.push(kid.isText ? { item: { kind: 'text', node: kid, outer: NO_DECOS }, marks: markList(kid) } : { item: { kind: 'node', node: kid, outer: NO_DECOS, inner: NO_RDECOS }, marks: markList(kid) });
        }

        return finish(parent, flat);
    }

    const size = parent.content.size;
    const starts = new Array<number>(n + 1);

    for (let i = 0, pos = 0; i <= n; i++) {
        starts[i] = pos;

        if (i < n) pos += kids[i].nodeSize;
    }

    const outer: Decoration[][] = new Array(n);
    const inner: RDeco[][] = new Array(n);
    const textDecos: RDeco[][] = new Array(n);
    const textWidgets: RDeco[][] = new Array(n);
    const boundary = new Map<number, RDeco[]>();

    const indexAt = (pos: number): number => {
        let lo = 0;
        let hi = n - 1;

        while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;

            if (starts[mid] <= pos) lo = mid;
            else hi = mid - 1;
        }

        return lo;
    };

    const push = <T>(lists: T[][], index: number, value: T): void => {
        (lists[index] ||= []).push(value);
    };

    for (const rd of decos) {
        const { from, to, deco } = rd;

        if (deco.type === 'widget') {
            if (from < 0 || from > size) continue;

            const i = n ? indexAt(from) : 0;

            if (!n || from === starts[i] || from === starts[i + 1]) {
                const list = boundary.get(from);

                if (list) list.push(rd);
                else boundary.set(from, [rd]);
            } else if (kids[i].isText) {
                push(textWidgets, i, rd);
            } else if (!kids[i].isLeaf) {
                const start = starts[i] + 1;

                push(inner, i, { from: from - start, to: from - start, deco });
            }
        } else if (deco.type === 'node') {
            if (!n || from < 0 || to > size) continue;

            const i = indexAt(from);

            if (starts[i] === from && starts[i + 1] === to) push(outer, i, deco);
        } else {
            const start = Math.max(from, 0);
            const end = Math.min(to, size);

            if (start >= end || !n) continue;

            for (let i = indexAt(start); i < n && starts[i] < end; i++) {
                const kid = kids[i];

                if (kid.isText) {
                    push(textDecos, i, { from: start, to: end, deco });
                } else if (kid.isLeaf) {
                    if (kid.isInline) push(outer, i, deco);
                } else {
                    const contentStart = starts[i] + 1;
                    const f = Math.max(start, contentStart) - contentStart;
                    const t = Math.min(end, starts[i + 1] - 1) - contentStart;

                    if (f < t) push(inner, i, { from: f, to: t, deco });
                }
            }
        }
    }

    const emitWidgets = (pos: number): void => {
        const list = boundary.get(pos);

        if (!list) return;

        list.sort(bySide);

        for (const rd of list) flat.push({ item: { kind: 'widget', deco: rd.deco }, marks: NO_MARKS });
    };

    for (let i = 0; i < n; i++) {
        const kid = kids[i];
        const start = starts[i];

        emitWidgets(start);

        if (!kid.isText) {
            flat.push({ item: { kind: 'node', node: kid, outer: outer[i] || NO_DECOS, inner: inner[i] || NO_RDECOS }, marks: markList(kid) });
            continue;
        }

        const length = kid.text!.length;
        const ranges = textDecos[i];
        const widgets = textWidgets[i];

        if (!ranges && !widgets) {
            flat.push({ item: { kind: 'text', node: kid, outer: NO_DECOS }, marks: markList(kid) });
            continue;
        }

        const cuts = new Set<number>([0, length]);

        for (const rd of ranges || []) {
            if (rd.from > start) cuts.add(rd.from - start);

            if (rd.to < start + length) cuts.add(rd.to - start);
        }

        for (const rd of widgets || []) cuts.add(rd.from - start);

        const points = Array.from(cuts).sort((a, b) => a - b);

        for (let k = 0; k < points.length - 1; k++) {
            const a = points[k];
            const b = points[k + 1];

            if (k > 0 && widgets) {
                for (const rd of widgets.filter((w) => w.from === start + a).sort(bySide)) flat.push({ item: { kind: 'widget', deco: rd.deco }, marks: NO_MARKS });
            }

            const covering = (ranges || []).filter((rd) => rd.from < start + b && rd.to > start + a).map((rd) => rd.deco);

            flat.push({ item: { kind: 'text', node: a === 0 && b === length ? kid : kid.cut(a, b), outer: covering.length ? covering : NO_DECOS }, marks: markList(kid) });
        }
    }

    emitWidgets(size);

    return finish(parent, flat);
}

/**
 * Takes the decorations of the whole document into the shape `buildItems` wants, for a node whose
 * content starts at 0.
 */
export function toRelative(decos: readonly Decoration[]): RDeco[] {
    return decos.map((deco) => ({ from: deco.from, to: deco.to, deco }));
}

/* ---- DOM output ----------------------------------------------------------------------------- */

interface Rendered {
    dom: DOMNode;
    contentDOM?: HTMLElement;
}

export function renderSpec(doc: Document, structure: DOMOutputSpec, xmlNS: string | null = null): Rendered {
    if (typeof structure === 'string') return { dom: doc.createTextNode(structure) };

    if ((structure as DOMNode).nodeType != null) return { dom: structure as DOMNode };

    if ((structure as { dom?: DOMNode }).dom && (structure as { dom: DOMNode }).dom.nodeType != null) return structure as Rendered;

    const spec = structure as readonly [string, ...any[]];
    const tagName = spec[0];
    const space = tagName.indexOf(' ');

    if (space > 0) xmlNS = tagName.slice(0, space);

    const dom = xmlNS ? doc.createElementNS(xmlNS, tagName.slice(space + 1)) : doc.createElement(tagName);
    const attrs = spec[1];
    let start = 1;
    let contentDOM: HTMLElement | undefined;

    if (attrs && typeof attrs === 'object' && attrs.nodeType == null && !Array.isArray(attrs)) {
        start = 2;

        for (const name in attrs) {
            if (attrs[name] == null) continue;

            /* Through the style object, so the browser normalizes the declarations the way it does for any parsed markup. */
            if (name === 'style') (dom as HTMLElement).style.cssText = attrs[name];
            else dom.setAttribute(name, attrs[name]);
        }
    }

    for (let i = start; i < spec.length; i++) {
        const child = spec[i];

        if (child === 0) {
            if (i < spec.length - 1 || i > start) throw new RangeError('Content hole must be the only child of its parent node');

            return { dom, contentDOM: dom as HTMLElement };
        }

        const { dom: inner, contentDOM: innerContent } = renderSpec(doc, child, xmlNS);

        dom.appendChild(inner);

        if (innerContent) {
            if (contentDOM) throw new RangeError('Multiple content holes');

            contentDOM = innerContent;
        }
    }

    return { dom, contentDOM };
}

/* ---- outer attributes ----------------------------------------------------------------------- */

function mergeAttrs(decos: readonly Decoration[]): MergedAttrs {
    const merged: MergedAttrs = { nodeName: undefined, classes: [], style: '', attrs: {} };

    for (const deco of decos) {
        const attrs = deco.attrs;

        if (!attrs) continue;

        for (const name of Object.keys(attrs)) {
            const value = attrs[name];

            if (value == null) continue;

            if (name === 'class') merged.classes.push(...value.split(/\s+/).filter(Boolean));
            else if (name === 'style') merged.style += (merged.style ? ';' : '') + value;
            else if (name === 'nodeName') merged.nodeName = value;
            else merged.attrs[name] = value;
        }
    }

    return merged;
}

function styleEntries(doc: Document, css: string): Array<[string, string, string]> {
    const style = doc.createElement('span').style;
    const entries: Array<[string, string, string]> = [];

    style.cssText = css;

    for (let i = 0; i < style.length; i++) entries.push([style[i], style.getPropertyValue(style[i]), style.getPropertyPriority(style[i])]);

    return entries;
}

export function applyAttrs(el: Element, prev: MergedAttrs | null, next: MergedAttrs | null, orig: Record<string, string | null>): void {
    for (const name of prev?.classes ?? []) if (!next || !next.classes.includes(name)) el.classList.remove(name);

    for (const name of next?.classes ?? []) el.classList.add(name);

    if (!el.classList.length) el.removeAttribute('class');

    const style = (el as HTMLElement).style;

    if (style) {
        if (prev?.style) for (const [name] of styleEntries(el.ownerDocument, prev.style)) style.removeProperty(name);

        if (next?.style) for (const [name, value, priority] of styleEntries(el.ownerDocument, next.style)) style.setProperty(name, value, priority);

        if (el.getAttribute('style') === '') el.removeAttribute('style');
    }

    for (const name of Object.keys(prev?.attrs ?? {})) {
        if (next && name in next.attrs) continue;

        const original = orig[name];

        if (original == null) el.removeAttribute(name);
        else el.setAttribute(name, original);
    }

    for (const name of Object.keys(next?.attrs ?? {})) {
        if (!(name in orig)) orig[name] = el.getAttribute(name);

        el.setAttribute(name, next!.attrs[name]);
    }
}

function applyOuter(desc: ViewDesc, el: Element, decos: readonly Decoration[]): void {
    const state: OuterState = (desc.outerState ||= { merged: null, orig: {} });
    const next = decos.length ? mergeAttrs(decos) : null;

    applyAttrs(el, state.merged, next, state.orig);

    state.merged = next;
}

/* ---- creating and updating descs ------------------------------------------------------------ */

function sameTypeAndAttrs(a: Node, b: Node): boolean {
    if (a.type !== b.type) return false;

    const attrsA = a.attrs;
    const attrsB = b.attrs;

    if (attrsA === attrsB) return true;

    for (const key in attrsA) if (!deepEqual(attrsA[key], attrsB[key])) return false;

    return true;
}

function deepEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;

    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;

    if (Array.isArray(a) !== Array.isArray(b)) return false;

    const keys = Object.keys(a as object);

    if (keys.length !== Object.keys(b as object).length) return false;

    return keys.every((key) => deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}

function exact(view: EditorView, desc: ViewDesc, item: Item): boolean {
    switch (item.kind) {
        case 'node':
            return desc instanceof NodeDesc && !(desc instanceof DocDesc) && (view.composingBlock === desc || (desc.dirty === CLEAN && desc.nodeVal === item.node && sameDecoList(desc.outer, item.outer) && sameRDecos(desc.inner, item.inner)));
        case 'text':
            return desc instanceof TextDesc && desc.dirty === CLEAN && desc.text === item.node.text && sameDecoList(desc.outer, item.outer);
        case 'widget':
            return desc instanceof WidgetDesc && desc.dirty === CLEAN && sameWidget(desc.deco, item.deco);
        case 'break':
            return desc instanceof BreakDesc && desc.dirty === CLEAN;
        default:
            return false;
    }
}

function canUpdate(desc: ViewDesc, item: Item): boolean {
    switch (item.kind) {
        case 'node':
            if (!(desc instanceof NodeDesc) || desc instanceof DocDesc || desc.dirty === CONTENT_DIRTY) return false;

            return desc.nodeView ? desc.nodeVal.type === item.node.type && !!desc.nodeView.update : sameTypeAndAttrs(desc.nodeVal, item.node);
        case 'text':
            return desc instanceof TextDesc && desc.dirty === CLEAN && sameDecoList(desc.outer, item.outer);
        case 'mark':
            return desc instanceof MarkDesc && desc.dirty !== CONTENT_DIRTY && desc.mark.eq(item.mark);
        default:
            return false;
    }
}

function update(view: EditorView, desc: ViewDesc, item: Item): boolean {
    if (item.kind === 'node') {
        const node = desc as NodeDesc;

        if (node.nodeView && !node.nodeView.update!(item.node, item.outer)) return false;

        updateNodeDesc(view, node, item);

        return true;
    }

    if (item.kind === 'text') {
        const text = desc as TextDesc;

        text.nodeVal = item.node;
        text.size = item.node.text!.length;

        if (text.textDOM.nodeValue !== text.text) text.textDOM.nodeValue = text.text;
    } else if (item.kind === 'mark') {
        syncChildren(desc, item.children, view);
        desc.dirty = CLEAN;
    }

    return true;
}

function updateNodeDesc(view: EditorView, desc: NodeDesc, item: NodeItem): void {
    desc.nodeVal = item.node;
    desc.size = item.node.nodeSize;

    if (!sameDecoList(desc.outer, item.outer) && desc.dom.nodeType === 1) applyOuter(desc, desc.dom as Element, item.outer);

    desc.outer = item.outer;
    desc.inner = item.inner;

    if (desc.contentDOM) syncChildren(desc, buildItems(item.node, item.inner), view);

    desc.dirty = CLEAN;
}

function createNodeDesc(view: EditorView, item: NodeItem): NodeDesc {
    const { node } = item;
    const doc = view.dom.ownerDocument;
    let dom: DOMNode;
    let contentDOM: HTMLElement | null | undefined;
    let nodeView: NodeView | null = null;
    let desc!: NodeDesc;
    const getPos = (): number | undefined => (desc && desc.parent ? desc.posBefore : undefined);
    const ctor = view.someProp('nodeViews', (views) => views[node.type.name]);

    if (ctor) {
        nodeView = ctor(node, view, getPos, item.outer);
        dom = nodeView.dom;
        contentDOM = node.isLeaf ? null : nodeView.contentDOM;
    } else {
        const toDOM = node.type.spec.toDOM;
        const rendered = toDOM
            ? renderSpec(doc, toDOM(node))
            : node.isLeaf
              ? { dom: doc.createElement('span') }
              : (() => {
                    const div = doc.createElement('div');

                    return { dom: div, contentDOM: div };
                })();

        dom = rendered.dom;
        contentDOM = node.isLeaf ? null : rendered.contentDOM;
    }

    if (dom.nodeType === 1) {
        const el = dom as HTMLElement;

        if (!contentDOM && !node.isText && el.nodeName !== 'BR' && !el.hasAttribute('contenteditable')) el.setAttribute('contenteditable', 'false');

        if (node.type.spec.draggable) el.draggable = true;
    }

    desc = new NodeDesc(node, dom, contentDOM || null, nodeView, item.outer, item.inner);

    if (item.outer.length && dom.nodeType === 1) applyOuter(desc, dom as Element, item.outer);

    if (desc.contentDOM) syncChildren(desc, buildItems(node, item.inner), view);

    return desc;
}

function createTextDesc(view: EditorView, item: TextItem): TextDesc {
    const doc = view.dom.ownerDocument;
    const textDOM = doc.createTextNode(item.node.text!);
    let dom: DOMNode = textDOM;
    let merged: MergedAttrs | null = null;

    if (item.outer.length) {
        merged = mergeAttrs(item.outer);

        const wrapper = doc.createElement(merged.nodeName || 'span');

        applyAttrs(wrapper, null, merged, {});
        wrapper.appendChild(textDOM);
        dom = wrapper;
    }

    const desc = new TextDesc(item.node, dom, textDOM, item.outer);

    desc.outerState = { merged, orig: {} };

    return desc;
}

function createWidgetDesc(view: EditorView, item: WidgetItem): WidgetDesc {
    const { deco } = item;
    const doc = view.dom.ownerDocument;
    let desc!: WidgetDesc;
    const getPos = (): number | undefined => (desc && desc.parent ? desc.posBefore : undefined);
    const source = deco.widget;
    let dom: DOMNode = typeof source === 'function' ? source(view, getPos) : source!;

    if (dom.nodeType !== 1) {
        const wrapper = doc.createElement('span');

        wrapper.appendChild(dom);
        dom = wrapper;
    }

    const el = dom as HTMLElement;

    el.setAttribute('contenteditable', 'false');
    el.setAttribute(IGNORE_ATTR, '');

    desc = new WidgetDesc(deco, dom);

    return desc;
}

function createDesc(view: EditorView, item: Item): ViewDesc {
    switch (item.kind) {
        case 'node':
            return createNodeDesc(view, item);
        case 'text':
            return createTextDesc(view, item);
        case 'widget':
            return createWidgetDesc(view, item);
        case 'break': {
            const br = view.dom.ownerDocument.createElement('br');

            br.className = TRAILING_BREAK_CLASS;
            br.setAttribute(IGNORE_ATTR, '');

            return new BreakDesc(br, null);
        }
        case 'mark': {
            const doc = view.dom.ownerDocument;
            const toDOM = item.mark.type.spec.toDOM!;
            const { dom, contentDOM } = renderSpec(doc, toDOM(item.mark, true));
            const desc = new MarkDesc(item.mark, dom, contentDOM || (dom as HTMLElement));

            syncChildren(desc, item.children, view);

            return desc;
        }
    }
}

/* ---- diffing -------------------------------------------------------------------------------- */

/**
 * Brings the children of a desc, and the DOM under its content element, in line with a list of
 * items. Pieces that are identical are kept, the ones that merely changed are patched, the rest are
 * rebuilt.
 */
export function syncChildren(parent: ViewDesc, items: readonly Item[], view: EditorView): void {
    const old = parent.children;
    const next: ViewDesc[] = [];
    const doomed: ViewDesc[] = [];
    let start = 0;

    while (start < old.length && start < items.length) {
        const desc = old[start];
        const item = items[start];

        if (exact(view, desc, item)) {
            adopt(desc, item);
        } else if (item.kind === 'mark' && canUpdate(desc, item)) {
            update(view, desc, item);
        } else {
            break;
        }

        next.push(desc);
        start++;
    }

    let oldEnd = old.length;
    let itemEnd = items.length;
    const tail: ViewDesc[] = [];

    while (oldEnd > start && itemEnd > start) {
        const desc = old[oldEnd - 1];
        const item = items[itemEnd - 1];

        if (exact(view, desc, item)) adopt(desc, item);
        else if (item.kind === 'mark' && canUpdate(desc, item)) update(view, desc, item);
        else break;

        tail.unshift(desc);
        oldEnd--;
        itemEnd--;
    }

    let cursor = start;

    for (let j = start; j < itemEnd; j++) {
        const item = items[j];
        let found = -1;

        for (let k = cursor; k < oldEnd; k++) {
            if (exact(view, old[k], item)) {
                found = k;
                break;
            }
        }

        if (found >= 0) {
            for (let k = cursor; k < found; k++) doomed.push(old[k]);

            adopt(old[found], item);
            next.push(old[found]);
            cursor = found + 1;
        } else if (cursor < oldEnd && canUpdate(old[cursor], item) && update(view, old[cursor], item)) {
            next.push(old[cursor]);
            cursor++;
        } else {
            next.push(createDesc(view, item));
        }
    }

    for (let k = cursor; k < oldEnd; k++) doomed.push(old[k]);

    for (const desc of doomed) desc.destroy();

    parent.children = next.concat(tail);

    for (const child of parent.children) child.parent = parent;

    syncDOM(parent);

    if (parent instanceof MarkDesc) parent.refreshSize();
}

function adopt(desc: ViewDesc, item: Item): void {
    if (item.kind === 'widget' && desc instanceof WidgetDesc) desc.deco = item.deco;
}

function syncDOM(parent: ViewDesc): void {
    const contentDOM = parent.contentDOM;

    if (!contentDOM) return;

    let cursor: DOMNode | null = contentDOM.firstChild;

    for (const child of parent.children) {
        if (child.dom === cursor) {
            cursor = cursor.nextSibling;
        } else {
            contentDOM.insertBefore(child.dom, cursor);
        }
    }

    while (cursor) {
        const following: DOMNode | null = cursor.nextSibling;

        contentDOM.removeChild(cursor);
        cursor = following;
    }
}

/**
 * Renders a document, with the decorations that apply to it, into the root desc.
 */
export function renderDoc(view: EditorView, root: DocDesc, doc: Node, decos: readonly Decoration[]): void {
    root.nodeVal = doc;
    root.size = doc.content.size;
    syncChildren(root, buildItems(doc, toRelative(decos)), view);
    root.dirty = CLEAN;
}
