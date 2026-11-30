import { NodeSelection, Selection } from './state';
import type { EditorState } from './state';
import { NodeDesc, ViewDesc } from './view-desc';
import type { EditorView } from './view';

type DOMNode = globalThis.Node;

export const SELECTED_CLASS = 'ProseMirror-selectednode';

export interface DOMSelectionRange {
    anchorNode: DOMNode;
    anchorOffset: number;
    focusNode: DOMNode;
    focusOffset: number;
}

interface Rect {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

type RootWithSelection = (Document | ShadowRoot) & { getSelection?: () => globalThis.Selection | null };

export function getDOMSelection(view: EditorView): globalThis.Selection | null {
    const root = view.root as RootWithSelection;

    return (root.getSelection ? root.getSelection() : null) || view.dom.ownerDocument.getSelection();
}

export function domSelectionRange(view: EditorView): DOMSelectionRange | null {
    const sel = getDOMSelection(view);

    if (!sel || !sel.anchorNode || !sel.focusNode) return null;

    return { anchorNode: sel.anchorNode, anchorOffset: sel.anchorOffset, focusNode: sel.focusNode, focusOffset: sel.focusOffset };
}

export function sameRange(a: DOMSelectionRange | null, b: DOMSelectionRange | null): boolean {
    return !!a && !!b && a.anchorNode === b.anchorNode && a.anchorOffset === b.anchorOffset && a.focusNode === b.focusNode && a.focusOffset === b.focusOffset;
}

export function isInside(view: EditorView, node: DOMNode | null): boolean {
    return !!node && view.dom.contains(node.nodeType === 1 ? node : node.parentNode);
}

function isFormControl(node: Element | null): boolean {
    return !!node && /^(INPUT|TEXTAREA|SELECT)$/.test(node.nodeName);
}

/**
 * Whether the browser's selection belongs to the editor right now: it is focused, or, when it is
 * read-only, the selection is inside it.
 */
export function ownsSelection(view: EditorView): boolean {
    const active = view.root.activeElement;

    if (view.editable) return active === view.dom;

    const range = domSelectionRange(view);

    return !!range && isInside(view, range.anchorNode) && isInside(view, range.focusNode);
}

/* ---- state to DOM --------------------------------------------------------------------------- */

function clearNodeSelection(view: EditorView): void {
    const desc = view.selectedDesc;

    if (!desc) return;

    view.selectedDesc = null;

    if (!desc.parent) return;

    if (desc.dom.nodeType === 1) (desc.dom as Element).classList.remove(SELECTED_CLASS);

    desc.nodeView?.deselectNode?.();
}

export function syncNodeSelection(view: EditorView): void {
    const sel = view.state.selection;
    const found = sel instanceof NodeSelection ? view.docView.descAt(sel.from) : undefined;
    const desc = found instanceof NodeDesc && !found.nodeVal.isText ? found : null;

    if (desc === view.selectedDesc) {
        if (desc && desc.dom.nodeType === 1) (desc.dom as Element).classList.add(SELECTED_CLASS);

        return;
    }

    clearNodeSelection(view);

    if (!desc) return;

    if (desc.dom.nodeType === 1) (desc.dom as Element).classList.add(SELECTED_CLASS);

    desc.nodeView?.selectNode?.();
    view.selectedDesc = desc;
}

export function selectionToDOM(view: EditorView, force = false): void {
    syncNodeSelection(view);

    if (view.composing || view.isDestroyed) return;

    if (!force && !ownsSelection(view)) return;

    const domSel = getDOMSelection(view);

    if (!domSel) return;

    const sel = view.state.selection;
    let target: DOMSelectionRange;

    if (sel.visible) {
        const anchor = view.docView.domFromPos(sel.anchor, sel.anchor < sel.head ? 1 : -1);
        const head = view.docView.domFromPos(sel.head, sel.head < sel.anchor ? 1 : -1);

        target = { anchorNode: anchor.node, anchorOffset: anchor.offset, focusNode: head.node, focusOffset: head.offset };
    } else {
        target = { anchorNode: view.dom, anchorOffset: 0, focusNode: view.dom, focusOffset: 0 };
    }

    const current = domSelectionRange(view);

    if (!sameRange(current, target)) {
        try {
            domSel.setBaseAndExtent(target.anchorNode, target.anchorOffset, target.focusNode, target.focusOffset);
        } catch {
            return;
        }
    }

    view.lastSelRange = domSelectionRange(view);
}

/* ---- DOM to state --------------------------------------------------------------------------- */

function selectionBetween(view: EditorView, $anchor: ReturnType<EditorState['doc']['resolve']>, $head: ReturnType<EditorState['doc']['resolve']>, bias?: number): Selection {
    return view.someProp('createSelectionBetween', (f) => f(view, $anchor, $head)) || Selection.between($anchor, $head, bias);
}

/**
 * Reads the browser selection and, when it differs from the state's, dispatches it.
 */
export function readSelection(view: EditorView): void {
    if (view.isDestroyed || view.composing) return;

    const range = domSelectionRange(view);

    if (!range || sameRange(range, view.lastSelRange)) return;

    if (!isInside(view, range.anchorNode) || !isInside(view, range.focusNode)) return;

    const active = view.root.activeElement;

    if (active && active !== view.dom && view.dom.contains(active) && isFormControl(active)) return;

    if (view.mouseDown && view.mouseDown.leaf != null) return;

    view.lastSelRange = range;

    const doc = view.state.doc;
    const head = view.docView.posFromDOM(range.focusNode, range.focusOffset, 1);

    if (head < 0) return;

    const collapsed = range.anchorNode === range.focusNode && range.anchorOffset === range.focusOffset;
    const anchor = collapsed ? head : view.docView.posFromDOM(range.anchorNode, range.anchorOffset, 1);

    if (anchor < 0) return;

    let selection: Selection | null = null;
    const $head = doc.resolve(head);
    const $anchor = doc.resolve(anchor);

    if (collapsed) {
        let desc: ViewDesc | undefined = ViewDesc.nearest(range.focusNode);

        while (desc && !desc.node) desc = desc.parent ?? undefined;

        const node = desc?.node;

        if (desc && node && desc.parent && node.isAtom && !node.isText && NodeSelection.isSelectable(node) && !(node.isInline && range.focusNode === desc.dom)) selection = NodeSelection.create(doc, desc.posBefore);
    } else if (anchor < head) {
        const after = $anchor.nodeAfter;

        if (after && after.isAtom && !after.isText && NodeSelection.isSelectable(after) && anchor + after.nodeSize === head) selection = NodeSelection.create(doc, anchor);
    }

    if (!selection) selection = selectionBetween(view, $anchor, $head, view.state.selection.head < head ? 1 : -1);

    if (selection.eq(view.state.selection)) return;

    const tr = view.state.tr.setSelection(selection);

    if (view.pointerActive()) tr.setMeta('pointer', true);

    view.dispatch(tr);
}

/* ---- geometry ------------------------------------------------------------------------------- */

function textRange(node: Text, from: number, to: number): Range {
    const range = node.ownerDocument.createRange();

    range.setStart(node, from);
    range.setEnd(node, to);

    return range;
}

function pickRect(rects: ArrayLike<DOMRect>, last: boolean): DOMRect | null {
    if (!rects.length) return null;

    return last ? rects[rects.length - 1] : rects[0];
}

function vertical(rect: Rect, left: boolean): Rect {
    const x = left ? rect.left : rect.right;

    return { left: x, right: x, top: rect.top, bottom: rect.bottom };
}

function horizontal(rect: Rect, top: boolean): Rect {
    const y = top ? rect.top : rect.bottom;

    return { left: rect.left, right: rect.right, top: y, bottom: y };
}

function nodeSize(node: DOMNode): number {
    return node.nodeType === 3 ? node.nodeValue!.length : node.childNodes.length;
}

function lineHeightOf(el: Element): number {
    const style = getComputedStyle(el);
    const lh = parseFloat(style.lineHeight);

    return Number.isNaN(lh) ? (parseFloat(style.fontSize) || 16) * 1.3 : lh;
}

export function coordsAtPos(view: EditorView, pos: number, side = 1): Rect {
    const { node, offset } = view.docView.domFromPos(pos, side < 0 ? -1 : 1);

    if (node.nodeType === 3) {
        const text = node as Text;
        const length = text.nodeValue!.length;
        const left = length === 0 || !((side < 0 && offset > 0) || offset >= length);
        const range = length === 0 ? textRange(text, 0, 0) : left ? textRange(text, offset, offset + 1) : textRange(text, offset - 1, offset);
        const rect = pickRect(range.getClientRects(), !left) || text.parentElement!.getBoundingClientRect();

        return vertical(rect, left);
    }

    const el = node as HTMLElement;
    const blockPosition = !view.state.doc.resolve(pos).parent.inlineContent;
    const before = offset ? el.childNodes[offset - 1] : null;
    const after = offset < el.childNodes.length ? el.childNodes[offset] : null;

    if (blockPosition) {
        if (before && before.nodeType === 1 && (side < 0 || !after)) return horizontal((before as Element).getBoundingClientRect(), false);

        if (after && after.nodeType === 1) return horizontal((after as Element).getBoundingClientRect(), true);

        return horizontal(el.getBoundingClientRect(), side >= 0);
    }

    if (before && (side < 0 || !after)) {
        if (before.nodeType === 3) {
            const rect = pickRect(textRange(before as Text, Math.max(0, nodeSize(before) - 1), nodeSize(before)).getClientRects(), true);

            if (rect) return vertical(rect, false);
        } else if (before.nodeType === 1 && (before.nodeName !== 'BR' || !before.nextSibling)) {
            return vertical((before as Element).getBoundingClientRect(), false);
        }
    }

    if (after) {
        if (after.nodeType === 3) {
            const rect = pickRect(textRange(after as Text, 0, Math.min(1, nodeSize(after))).getClientRects(), false);

            if (rect) return vertical(rect, true);
        } else if (after.nodeType === 1) {
            return vertical((after as Element).getBoundingClientRect(), true);
        }
    }

    const box = el.getBoundingClientRect();
    const height = lineHeightOf(el);

    return { left: box.left, right: box.left, top: box.top, bottom: Math.min(box.bottom, box.top + height) };
}

type CaretDocument = Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: DOMNode; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

export function posAtCoords(view: EditorView, coords: { left: number; top: number }): { pos: number; inside: number } | null {
    const root = view.root;
    const elt = root.elementFromPoint(coords.left, coords.top);

    if (!elt || !view.dom.contains(elt)) return null;

    const doc = view.dom.ownerDocument as CaretDocument;
    let node: DOMNode | null = null;
    let offset = 0;
    const position = doc.caretPositionFromPoint?.(coords.left, coords.top);

    if (position) {
        node = position.offsetNode;
        offset = position.offset;
    } else {
        const range = doc.caretRangeFromPoint?.(coords.left, coords.top);

        if (range) {
            node = range.startContainer;
            offset = range.startOffset;
        }
    }

    let pos = node && view.dom.contains(node) ? view.docView.posFromDOM(node, offset, 1) : -1;
    const desc = ViewDesc.nearest(elt, true);

    if (pos < 0) {
        const box = elt.getBoundingClientRect();

        if (!desc || desc === view.docView) {
            pos = coords.top < box.top + box.height / 2 ? 0 : view.docView.size;
        } else if (!desc.contentDOM) {
            pos = coords.left < box.left + box.width / 2 ? desc.posBefore : desc.posBefore + desc.size;
        } else {
            pos = coords.top < box.top + box.height / 2 ? desc.posAtStart : desc.posAtEnd;
        }
    }

    return { pos, inside: desc && desc !== view.docView ? desc.posAtStart - desc.border : -1 };
}

export function endOfTextblock(view: EditorView, dir: 'up' | 'down' | 'left' | 'right' | 'forward' | 'backward', state: EditorState): boolean {
    const sel = state.selection;
    const $head = sel.$head;

    if (!$head.parent.inlineContent) return false;

    if (dir === 'up' || dir === 'down') {
        const desc = view.docView.descAt($head.before());
        const block = desc?.dom instanceof Element ? desc.dom : view.dom;
        const rect = block.getBoundingClientRect();
        const style = getComputedStyle(block);
        const caret = coordsAtPos(view, sel.head, dir === 'up' ? -1 : 1);
        const threshold = lineHeightOf(block) * 0.75;

        return dir === 'up' ? caret.top - (rect.top + (parseFloat(style.paddingTop) || 0)) < threshold : rect.bottom - (parseFloat(style.paddingBottom) || 0) - caret.bottom < threshold;
    }

    const rtl = getComputedStyle(view.dom).direction === 'rtl';
    const backward = dir === 'backward' || (dir === 'left') !== rtl;

    return backward ? $head.parentOffset === 0 : $head.parentOffset === $head.parent.content.size;
}

/* ---- scrolling ------------------------------------------------------------------------------ */

function parentOf(node: DOMNode): DOMNode | null {
    const parent = node.parentNode;

    return parent && parent.nodeType === 11 ? (parent as ShadowRoot).host : parent;
}

function scrollRectIntoView(view: EditorView, source: Rect, margin = 5): void {
    const rect = { ...source };
    const win = view.dom.ownerDocument.defaultView;

    for (let node: DOMNode | null = view.dom; node; node = parentOf(node)) {
        if (node.nodeType !== 1) continue;

        const el = node as HTMLElement;

        if (el === el.ownerDocument.documentElement || el === el.ownerDocument.body) {
            if (!win) break;

            let dx = 0;
            let dy = 0;

            if (rect.top < margin) dy = rect.top - margin;
            else if (rect.bottom > win.innerHeight - margin) dy = rect.bottom - win.innerHeight + margin;

            if (rect.left < margin) dx = rect.left - margin;
            else if (rect.right > win.innerWidth - margin) dx = rect.right - win.innerWidth + margin;

            if (dx || dy) win.scrollBy(dx, dy);

            break;
        }

        const style = getComputedStyle(el);
        const scrollsY = /(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight;
        const scrollsX = /(auto|scroll|overlay)/.test(style.overflowX) && el.scrollWidth > el.clientWidth;

        if (!scrollsY && !scrollsX) continue;

        const bounds = el.getBoundingClientRect();
        let dx = 0;
        let dy = 0;

        if (scrollsY) {
            if (rect.top < bounds.top + margin) dy = rect.top - bounds.top - margin;
            else if (rect.bottom > bounds.bottom - margin) dy = rect.bottom - bounds.bottom + margin;
        }

        if (scrollsX) {
            if (rect.left < bounds.left + margin) dx = rect.left - bounds.left - margin;
            else if (rect.right > bounds.right - margin) dx = rect.right - bounds.right + margin;
        }

        if (dy) {
            const before = el.scrollTop;

            el.scrollTop += dy;
            dy = el.scrollTop - before;
        }

        if (dx) {
            const before = el.scrollLeft;

            el.scrollLeft += dx;
            dx = el.scrollLeft - before;
        }

        rect.top -= dy;
        rect.bottom -= dy;
        rect.left -= dx;
        rect.right -= dx;
    }
}

export function scrollToSelection(view: EditorView): void {
    const sel = view.state.selection;
    let rect: Rect;

    if (sel instanceof NodeSelection) {
        const dom = view.nodeDOM(sel.from);

        rect = dom && dom.nodeType === 1 ? (dom as Element).getBoundingClientRect() : coordsAtPos(view, sel.from, 1);
    } else {
        rect = coordsAtPos(view, sel.head, 1);
    }

    scrollRectIntoView(view, rect);
}
