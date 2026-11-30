import type { Decoration } from './decorations';
import type { Mark, Node } from './model';
import type { NodeView } from './view';

type DOMNode = globalThis.Node;

const DESC_KEY = '__pViewDesc';

export const CLEAN = 0;
export const CHILD_DIRTY = 1;
export const CONTENT_DIRTY = 2;

/**
 * A decoration positioned relative to the start of the content of the node that carries it.
 */
export interface RDeco {
    from: number;
    to: number;
    deco: Decoration;
}

export interface MergedAttrs {
    nodeName: string | undefined;
    classes: string[];
    style: string;
    attrs: Record<string, string>;
}

export interface OuterState {
    merged: MergedAttrs | null;
    orig: Record<string, string | null>;
}

interface DescHolder {
    [DESC_KEY]?: ViewDesc;
}

export function getDesc(dom: DOMNode | null | undefined): ViewDesc | undefined {
    return dom ? (dom as unknown as DescHolder)[DESC_KEY] : undefined;
}

function setDesc(dom: DOMNode, desc: ViewDesc | undefined): void {
    (dom as unknown as DescHolder)[DESC_KEY] = desc;
}

export function domIndex(node: DOMNode): number {
    let index = 0;

    for (let child = node.previousSibling; child; child = child.previousSibling) index++;

    return index;
}

/**
 * One piece of the view tree: the link between a stretch of the document and the DOM that shows it.
 * Positions are computed by walking these, never by reading the DOM, so they stay O(depth).
 */
export abstract class ViewDesc {
    parent: ViewDesc | null = null;

    children: ViewDesc[] = [];

    dirty = CLEAN;

    size = 0;

    outerState: OuterState | null = null;

    constructor(
        public dom: DOMNode,
        public contentDOM: HTMLElement | null
    ) {
        setDesc(dom, this);
    }

    get node(): Node | null {
        return null;
    }

    get nodeDOM(): DOMNode {
        return this.dom;
    }

    get border(): number {
        return 0;
    }

    get domAtom(): boolean {
        return false;
    }

    get posBefore(): number {
        return this.parent ? this.parent.posBeforeChild(this) : 0;
    }

    get posAtStart(): number {
        return this.parent ? this.parent.posBeforeChild(this) + this.border : 0;
    }

    get posAtEnd(): number {
        return this.posAtStart + this.size - 2 * this.border;
    }

    posBeforeChild(child: ViewDesc): number {
        let pos = this.posAtStart;

        for (const current of this.children) {
            if (current === child) return pos;

            pos += current.size;
        }

        throw new RangeError('Not a child of this desc');
    }

    /* eslint-disable @typescript-eslint/no-unused-vars -- overridden by the descs that have something to say */
    stopEvent(_event: Event): boolean {
        return false;
    }

    ignoreMutation(_mutation: MutationRecord): boolean {
        return false;
    }
    /* eslint-enable @typescript-eslint/no-unused-vars */

    destroy(): void {
        this.parent = null;

        if (getDesc(this.dom) === this) setDesc(this.dom, undefined);

        for (const child of this.children) child.destroy();
    }

    markDirty(): void {
        this.dirty = CONTENT_DIRTY;

        for (let parent = this.parent; parent; parent = parent.parent) if (parent.dirty < CHILD_DIRTY) parent.dirty = CHILD_DIRTY;
    }

    /**
     * The DOM position of an offset inside this desc, where `side` says which neighbour to lean
     * towards when the position falls between two pieces of DOM.
     */
    domFromPos(pos: number, side: number): { node: DOMNode; offset: number } {
        const contentDOM = this.contentDOM;

        if (!contentDOM) return { node: this.dom, offset: 0 };

        let i = 0;
        let offset = 0;

        for (let curPos = 0; i < this.children.length; i++) {
            const child = this.children[i];
            const end = curPos + child.size;

            if (end > pos || child instanceof BreakDesc) {
                offset = pos - curPos;
                break;
            }

            curPos = end;
        }

        if (offset && i < this.children.length) return this.children[i].domFromPos(offset - this.children[i].border, side);

        for (let prev: ViewDesc | undefined; i && !(prev = this.children[i - 1]).size && prev instanceof WidgetDesc && prev.side >= 0; i--);

        if (side <= 0) {
            let prev: ViewDesc | null;
            let enter = true;

            for (; ; i--, enter = false) {
                prev = i ? this.children[i - 1] : null;

                if (!prev || prev.dom.parentNode === contentDOM) break;
            }

            if (prev && side && enter && !prev.border && !prev.domAtom) return prev.domFromPos(prev.size, side);

            return { node: contentDOM, offset: prev ? domIndex(prev.dom) + 1 : 0 };
        }

        let next: ViewDesc | null;
        let enter = true;

        for (; ; i++, enter = false) {
            next = i < this.children.length ? this.children[i] : null;

            if (!next || next.dom.parentNode === contentDOM) break;
        }

        if (next && enter && !next.border && !next.domAtom) return next.domFromPos(0, side);

        return { node: contentDOM, offset: next ? domIndex(next.dom) : contentDOM.childNodes.length };
    }

    localPosFromDOM(dom: DOMNode, offset: number, bias: number): number {
        const contentDOM = this.contentDOM;

        if (contentDOM && contentDOM.contains(dom.nodeType === 1 ? dom : dom.parentNode)) {
            if (bias < 0) {
                let domBefore: DOMNode | null;

                if (dom === contentDOM) {
                    domBefore = dom.childNodes[offset - 1] ?? null;
                } else {
                    while (dom.parentNode !== contentDOM) dom = dom.parentNode!;

                    domBefore = dom.previousSibling;
                }

                for (; domBefore; domBefore = domBefore.previousSibling) {
                    const desc = getDesc(domBefore);

                    if (desc && desc.parent === this) return this.posBeforeChild(desc) + desc.size;
                }

                return this.posAtStart;
            }

            let domAfter: DOMNode | null;

            if (dom === contentDOM) {
                domAfter = dom.childNodes[offset] ?? null;
            } else {
                while (dom.parentNode !== contentDOM) dom = dom.parentNode!;

                domAfter = dom.nextSibling;
            }

            for (; domAfter; domAfter = domAfter.nextSibling) {
                const desc = getDesc(domAfter);

                if (desc && desc.parent === this) return this.posBeforeChild(desc);
            }

            return this.posAtEnd;
        }

        let atEnd: boolean | undefined;

        if (dom === this.dom && contentDOM) {
            atEnd = offset > domIndex(contentDOM);
        } else if (contentDOM && contentDOM !== this.dom && this.dom.contains(contentDOM)) {
            atEnd = (dom.compareDocumentPosition(contentDOM) & 2) > 0;
        } else if (this.dom.firstChild) {
            if (offset === 0) {
                for (let search: DOMNode | null = dom; ; search = search.parentNode) {
                    if (search === this.dom) {
                        atEnd = false;
                        break;
                    }

                    if (!search || search.previousSibling) break;
                }
            }

            if (atEnd == null && offset === dom.childNodes.length) {
                for (let search: DOMNode | null = dom; ; search = search.parentNode) {
                    if (search === this.dom) {
                        atEnd = true;
                        break;
                    }

                    if (!search || search.nextSibling) break;
                }
            }
        }

        return (atEnd == null ? bias > 0 : atEnd) ? this.posAtEnd : this.posAtStart;
    }

    descAt(pos: number): ViewDesc | undefined {
        for (let i = 0, offset = 0; i < this.children.length; i++) {
            let child = this.children[i];
            const end = offset + child.size;

            if (offset === pos && end !== offset) {
                while (!child.border && child.children.length) {
                    const inner = child.children.find((candidate) => candidate.size);

                    if (!inner) break;

                    child = inner;
                }

                return child;
            }

            if (pos < end) return child.descAt(pos - offset - child.border);

            offset = end;
        }

        return undefined;
    }

    /**
     * The nearest desc around a DOM node, skipping the ones that are not nodes when asked to.
     */
    static nearest(dom: DOMNode, onlyNodes = false): ViewDesc | undefined {
        for (let first = true, cur: DOMNode | null = dom; cur; cur = cur.parentNode) {
            const desc = getDesc(cur);

            if (desc && (!onlyNodes || desc.node)) {
                const nodeDOM = desc.nodeDOM;

                if (first && !(nodeDOM.nodeType === 1 ? nodeDOM.contains(dom.nodeType === 1 ? dom : dom.parentNode) : nodeDOM === dom)) first = false;
                else return desc;
            }
        }

        return undefined;
    }

    /**
     * The document position of a DOM position, or -1 when the DOM is not ours.
     */
    posFromDOM(dom: DOMNode, offset: number, bias: number): number {
        for (let scan: DOMNode | null = dom; scan; scan = scan.parentNode) {
            const desc = getDesc(scan);

            if (desc) {
                for (let cur: ViewDesc | null = desc; cur; cur = cur.parent) if (cur === this) return desc.localPosFromDOM(dom, offset, bias);

                return -1;
            }
        }

        return -1;
    }
}

export class NodeDesc extends ViewDesc {
    outer: readonly Decoration[];

    inner: readonly RDeco[];

    constructor(
        public nodeVal: Node,
        dom: DOMNode,
        contentDOM: HTMLElement | null,
        readonly nodeView: NodeView | null,
        outer: readonly Decoration[],
        inner: readonly RDeco[]
    ) {
        super(dom, contentDOM);

        this.outer = outer;
        this.inner = inner;
        this.size = nodeVal.nodeSize;
    }

    override get node(): Node {
        return this.nodeVal;
    }

    override get border(): number {
        return this.nodeVal.isLeaf ? 0 : 1;
    }

    override get domAtom(): boolean {
        return this.nodeVal.isAtom;
    }

    override stopEvent(event: Event): boolean {
        return this.nodeView?.stopEvent?.(event) ?? false;
    }

    override ignoreMutation(mutation: MutationRecord): boolean {
        return this.nodeView?.ignoreMutation?.(mutation) ?? false;
    }

    override destroy(): void {
        this.nodeView?.destroy?.();

        super.destroy();
    }
}

/**
 * The document node, rendered straight into the editor element. Its positions start at 0 and it
 * has no border.
 */
export class DocDesc extends NodeDesc {
    constructor(node: Node, dom: HTMLElement) {
        super(node, dom, dom, null, [], []);

        this.size = node.content.size;
    }

    override get border(): number {
        return 0;
    }

    override get domAtom(): boolean {
        return false;
    }
}

export class TextDesc extends ViewDesc {
    constructor(
        public nodeVal: Node,
        dom: DOMNode,
        readonly textDOM: Text,
        public outer: readonly Decoration[]
    ) {
        super(dom, null);

        this.size = nodeVal.text!.length;
    }

    override get node(): Node {
        return this.nodeVal;
    }

    override get nodeDOM(): DOMNode {
        return this.textDOM;
    }

    get text(): string {
        return this.nodeVal.text!;
    }

    override domFromPos(pos: number): { node: DOMNode; offset: number } {
        return { node: this.textDOM, offset: pos };
    }

    override localPosFromDOM(dom: DOMNode, offset: number, bias: number): number {
        if (dom === this.textDOM) return this.posAtStart + Math.min(offset, this.size);

        return super.localPosFromDOM(dom, offset, bias);
    }
}

/**
 * A wrapper element a mark renders to; it has the size of its content.
 */
export class MarkDesc extends ViewDesc {
    constructor(
        readonly mark: Mark,
        dom: DOMNode,
        contentDOM: HTMLElement
    ) {
        super(dom, contentDOM);
    }

    refreshSize(): void {
        let size = 0;

        for (const child of this.children) size += child.size;

        this.size = size;
    }
}

export class WidgetDesc extends ViewDesc {
    constructor(
        public deco: Decoration,
        dom: DOMNode
    ) {
        super(dom, null);
    }

    get side(): number {
        return this.deco.side;
    }

    override get domAtom(): boolean {
        return true;
    }

    override stopEvent(event: Event): boolean {
        const stop = this.deco.spec['stopEvent'] as ((event: Event) => boolean) | undefined;

        return stop ? stop(event) : false;
    }

    override ignoreMutation(): boolean {
        return true;
    }

    override destroy(): void {
        const destroy = this.deco.spec['destroy'] as ((node: DOMNode) => void) | undefined;

        destroy?.(this.dom);

        super.destroy();
    }
}

/**
 * The `<br>` that keeps a textblock that is empty, or ends in a hard break or an atom, a line the
 * caret can sit on. It has no size.
 */
export class BreakDesc extends ViewDesc {
    override get domAtom(): boolean {
        return true;
    }
}
