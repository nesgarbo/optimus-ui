import { DOMParser as ModelDOMParser } from './dom';
import { Fragment } from './model';
import type { Node, ResolvedPos } from './model';
import { NodeSelection, TextSelection } from './state';
import type { EditorState } from './state';
import { canSplit } from './transform';
import { BreakDesc, NodeDesc, TextDesc, ViewDesc, WidgetDesc, getDesc } from './view-desc';
import { IGNORE_ATTR, TRAILING_BREAK_CLASS } from './view-render';
import { domSelectionRange, isInside, posAtCoords, readSelection, selectionToDOM } from './view-selection';
import type { EditorView } from './view';

type DOMNode = globalThis.Node;

/* ---- text units ----------------------------------------------------------------------------- */

interface SegmentLike {
    segment: string;
    isWordLike?: boolean;
}

type SegmenterCtor = new (locale?: string, options?: { granularity: 'grapheme' | 'word' }) => { segment: (text: string) => Iterable<SegmentLike> };

function segmenter(granularity: 'grapheme' | 'word'): InstanceType<SegmenterCtor> | null {
    const ctor = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;

    return ctor ? new ctor(undefined, { granularity }) : null;
}

function graphemeLength(text: string, backward: boolean): number {
    const seg = segmenter('grapheme');

    if (!seg) {
        const points = Array.from(text);

        return backward ? (points[points.length - 1] || '').length : (points[0] || '').length;
    }

    const sample = backward ? text.slice(-64) : text.slice(0, 64);
    let result = 0;

    for (const part of seg.segment(sample)) {
        result = part.segment.length;

        if (!backward) break;
    }

    return result || 1;
}

function wordLength(text: string, backward: boolean): number {
    const seg = segmenter('word');
    const sample = backward ? text.slice(-256) : text.slice(0, 256);
    const parts = seg ? Array.from(seg.segment(sample), (part) => part.segment) : sample.match(backward ? /\s*\S+\s*$|\s+$/ : /\s*\S+|\s+/g) || [sample];
    const ordered = backward ? parts.slice().reverse() : parts;
    let length = 0;
    let seenWord = false;

    for (const part of ordered) {
        const blank = /^\s+$/.test(part);

        if (seenWord && blank) break;

        length += part.length;

        if (!blank) seenWord = true;

        if (seenWord && !backward) break;
    }

    return length || graphemeLength(text, backward);
}

function deletionRange(state: EditorState, backward: boolean, unit: 'char' | 'word' | 'line'): [number, number] | null {
    const sel = state.selection;

    if (!sel.empty) return [sel.from, sel.to];

    const $pos = sel.$head;

    if (!$pos.parent.inlineContent) return null;

    if (unit === 'line') {
        if (backward) return $pos.pos > $pos.start() ? [$pos.start(), $pos.pos] : null;

        return $pos.pos < $pos.end() ? [$pos.pos, $pos.end()] : null;
    }

    const node = backward ? $pos.nodeBefore : $pos.nodeAfter;

    if (!node) return null;

    if (!node.isText) return backward ? [$pos.pos - node.nodeSize, $pos.pos] : [$pos.pos, $pos.pos + node.nodeSize];

    const length = unit === 'word' ? wordLength(node.text!, backward) : graphemeLength(node.text!, backward);

    return backward ? [$pos.pos - length, $pos.pos] : [$pos.pos, $pos.pos + length];
}

/* ---- beforeinput ---------------------------------------------------------------------------- */

const IGNORED_INPUT = /^(history|format|insertOrderedList|insertUnorderedList|insertHorizontalRule|insertLink|insertFromPaste|insertFromDrop|insertFromYank)/;

function splitBlock(view: EditorView): void {
    const tr = view.state.tr;

    if (!tr.selection.empty) tr.deleteSelection();

    const { $from } = tr.selection;

    if (!$from.parent.isTextblock || !canSplit(tr.doc, $from.pos)) return;

    tr.split($from.pos).scrollIntoView();
    view.dispatch(tr.setMeta('uiEvent', 'enter'));
}

function insertText(view: EditorView, from: number, to: number, text: string): void {
    const state = view.state;

    if (view.someProp('handleTextInput', (f) => f(view, from, to, text, () => state.tr.insertText(text, from, to)))) return;

    const sel = state.selection;
    const replacesSelection = from === sel.from && to === sel.to;
    const tr = replacesSelection ? state.tr.insertText(text) : state.tr.insertText(text, from, to);

    view.dispatch(tr.scrollIntoView().setMeta('uiEvent', 'input'));
}

function targetRange(view: EditorView, event: InputEvent): [number, number] | null {
    const range = event.getTargetRanges?.()[0];

    if (!range) return null;

    const from = view.docView.posFromDOM(range.startContainer, range.startOffset, 1);
    const to = view.docView.posFromDOM(range.endContainer, range.endOffset, -1);

    return from < 0 || to < 0 ? null : [Math.min(from, to), Math.max(from, to)];
}

export function onBeforeInput(view: EditorView, event: InputEvent): void {
    if (view.composing || event.isComposing || !event.cancelable) return;

    readSelection(view);

    const type = event.inputType;
    const state = view.state;
    const sel = state.selection;

    if (type === 'insertText') {
        event.preventDefault();

        const text = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';

        if (text) insertText(view, sel.from, sel.to, text);
    } else if (type === 'insertReplacementText') {
        event.preventDefault();

        const text = event.dataTransfer?.getData('text/plain') || event.data || '';
        const range = targetRange(view, event) || [sel.from, sel.to];

        if (text) {
            const tr = state.tr.insertText(text, range[0], range[1]);

            view.dispatch(tr.scrollIntoView().setMeta('uiEvent', 'input'));
        }
    } else if (type === 'insertParagraph') {
        event.preventDefault();
        splitBlock(view);
    } else if (type === 'insertLineBreak') {
        event.preventDefault();

        const hardBreak = state.schema.nodes['hardBreak'];

        if (hardBreak) view.dispatch(state.tr.replaceSelectionWith(hardBreak.create()).scrollIntoView().setMeta('uiEvent', 'input'));
    } else if (/^delete/.test(type)) {
        event.preventDefault();

        const backward = /Backward$/.test(type);
        const unit = /Word/.test(type) ? 'word' : /Line/.test(type) ? 'line' : 'char';
        const range = type === 'deleteByCut' || type === 'deleteContent' ? ([sel.from, sel.to] as [number, number]) : deletionRange(state, backward, unit);

        if (range && range[0] < range[1]) {
            const tr = sel.empty ? state.tr.delete(range[0], range[1]) : state.tr.deleteSelection();

            view.dispatch(tr.scrollIntoView().setMeta('uiEvent', 'input'));
        }
    } else if (IGNORED_INPUT.test(type)) {
        event.preventDefault();
    }
}

/* ---- keys ----------------------------------------------------------------------------------- */

export function onKeyDown(view: EditorView, event: KeyboardEvent): void {
    view.shiftKey = event.shiftKey;

    if (view.composing || event.isComposing || event.keyCode === 229) return;

    readSelection(view);

    if (view.someProp('handleKeyDown', (f) => f(view, event))) event.preventDefault();
}

export function onKeyPress(view: EditorView, event: KeyboardEvent): void {
    if (view.composing) return;

    if (view.someProp('handleKeyPress', (f) => f(view, event))) event.preventDefault();
}

/* ---- reading the DOM back ------------------------------------------------------------------- */

function findDiffStart(a: Fragment, b: Fragment, pos = 0): number | null {
    for (let i = 0; ; i++) {
        if (i === a.childCount || i === b.childCount) return a.childCount === b.childCount ? null : pos;

        const childA = a.child(i);
        const childB = b.child(i);

        if (childA === childB) {
            pos += childA.nodeSize;
            continue;
        }

        if (!childA.sameMarkup(childB)) return pos;

        if (childA.isText && childA.text !== childB.text) {
            for (let j = 0; childA.text![j] === childB.text![j]; j++) pos++;

            return pos;
        }

        if (childA.content.size || childB.content.size) {
            const inner = findDiffStart(childA.content, childB.content, pos + 1);

            if (inner != null) return inner;
        }

        pos += childA.nodeSize;
    }
}

function findDiffEnd(a: Fragment, b: Fragment, posA = a.size, posB = b.size): { a: number; b: number } | null {
    for (let iA = a.childCount, iB = b.childCount; ;) {
        if (iA === 0 || iB === 0) return iA === iB ? null : { a: posA, b: posB };

        const childA = a.child(--iA);
        const childB = b.child(--iB);
        const size = childA.nodeSize;

        if (childA === childB) {
            posA -= size;
            posB -= size;
            continue;
        }

        if (!childA.sameMarkup(childB)) return { a: posA, b: posB };

        if (childA.isText && childA.text !== childB.text) {
            const textA = childA.text!;
            const textB = childB.text!;
            const min = Math.min(textA.length, textB.length);
            let same = 0;

            while (same < min && textA[textA.length - same - 1] === textB[textB.length - same - 1]) {
                same++;
                posA--;
                posB--;
            }

            return { a: posA, b: posB };
        }

        if (childA.content.size || childB.content.size) {
            const inner = findDiffEnd(childA.content, childB.content, posA - 1, posB - 1);

            if (inner) return inner;
        }

        posA -= size;
        posB -= size;
    }
}

interface Edit {
    desc: NodeDesc;
    from: number;
    to: number;
    content: Fragment;
    size: number;
}

function readBlock(view: EditorView, desc: NodeDesc): Edit | null {
    const contentDOM = desc.contentDOM;

    if (!contentDOM) return null;

    const clone = contentDOM.cloneNode(true) as HTMLElement;

    clone.querySelectorAll(`[${IGNORE_ATTR}], .${TRAILING_BREAK_CLASS}`).forEach((el) => el.remove());

    const parsed = ModelDOMParser.fromSchema(view.state.schema).parse(clone, { topNode: desc.nodeVal, preserveWhitespace: 'full' });
    const before = desc.nodeVal.content;
    const after = parsed.content;
    let start = findDiffStart(before, after);

    if (start == null) return null;

    const end = findDiffEnd(before, after)!;

    start = Math.min(start, end.a, end.b);

    const base = desc.posBefore + 1;

    return { desc, from: base + start, to: base + end.a, content: after.cut(start, end.b), size: after.size };
}

function safeReadBlock(view: EditorView, desc: NodeDesc): Edit | null {
    try {
        return readBlock(view, desc);
    } catch {
        return null;
    }
}

/**
 * The size, in model positions, of the content before a DOM position inside a textblock.
 */
function offsetInBlock(view: EditorView, root: HTMLElement, node: DOMNode, offset: number): number {
    const hardBreak = !!view.state.schema.nodes['hardBreak'];
    let total = 0;

    const walk = (parent: DOMNode): number | null => {
        for (let i = 0; ; i++) {
            if (parent === node && i === offset) return total;

            const child = parent.childNodes[i];

            if (!child) return null;

            if (child.nodeType === 3) {
                if (child === node) return total + offset;

                total += child.nodeValue!.length;
            } else if (child.nodeType === 1) {
                const el = child as Element;
                const inside = el === node || el.contains(node);

                if (el.hasAttribute(IGNORE_ATTR) || el.classList.contains(TRAILING_BREAK_CLASS)) {
                    if (inside) return total;
                } else if (getDesc(el) instanceof NodeDesc && (getDesc(el) as NodeDesc).nodeVal.isLeaf) {
                    if (inside) return total;

                    total += 1;
                } else if (el.nodeName === 'BR') {
                    if (inside) return total;

                    total += hardBreak ? 1 : 0;
                } else {
                    const found = walk(el);

                    if (found != null) return found;
                }
            }
        }
    };

    return walk(root) ?? total;
}

function blockOf(desc: ViewDesc | undefined): NodeDesc | null {
    for (let cur = desc; cur; cur = cur.parent ?? undefined) if (cur instanceof NodeDesc && cur.nodeVal.isTextblock) return cur;

    return null;
}

/**
 * Applies what the DOM says about a set of textblocks to the state: the minimal replacement per
 * block, in one transaction, and a fresh render of every block that was read.
 */
export function readBlocks(view: EditorView, blocks: Iterable<NodeDesc>, meta: string | null): void {
    const state = view.state;
    const list = Array.from(new Set(blocks)).filter((block) => block.parent);

    if (!list.length) return;

    if (view.docView.nodeVal !== state.doc) {
        view.rebuild();

        return;
    }

    const edits: Edit[] = [];
    const range = domSelectionRange(view);
    let selection: { block: NodeDesc; anchor: number; head: number } | null = null;

    for (const block of list) {
        const edit = safeReadBlock(view, block);

        if (edit) edits.push(edit);

        const content = block.contentDOM!;

        if (range && !selection && content.contains(range.focusNode)) {
            const head = offsetInBlock(view, content, range.focusNode, range.focusOffset);
            const anchor = content.contains(range.anchorNode) ? offsetInBlock(view, content, range.anchorNode, range.anchorOffset) : head;

            selection = { block, anchor, head };
        }
    }

    for (const block of list) {
        block.markDirty();
        view.hasDirty = true;
    }

    if (!edits.length) {
        view.renderNow();

        return;
    }

    edits.sort((a, b) => b.from - a.from);

    const tr = state.tr;

    for (const edit of edits) tr.replaceWith(edit.from, edit.to, edit.content);

    if (selection) {
        const sel = selection;
        const edit = edits.find((candidate) => candidate.desc === sel.block);
        const base = tr.mapping.map(sel.block.posBefore + 1, -1);
        const max = edit ? edit.size : sel.block.nodeVal.content.size;
        const resolve = (offset: number): ResolvedPos => tr.doc.resolve(Math.min(tr.doc.content.size, base + Math.min(offset, max)));
        const $head = resolve(sel.head);

        if ($head.parent.inlineContent) tr.setSelection(new TextSelection(resolve(sel.anchor).parent.inlineContent ? resolve(sel.anchor) : $head, $head));
    }

    if (meta) tr.setMeta(meta, true);

    view.dispatch(tr.setMeta('uiEvent', 'input'));

    if (view.hasDirty) view.renderNow();
}

/* ---- mutations ------------------------------------------------------------------------------ */

export interface DirtySet {
    blocks: Set<NodeDesc>;
    full: boolean;
}

export function collectMutations(view: EditorView, records: readonly MutationRecord[]): DirtySet {
    const result: DirtySet = { blocks: new Set(), full: false };

    for (const record of records) {
        const target = record.target;

        if (!view.dom.contains(target)) continue;

        const desc = ViewDesc.nearest(target);

        if (!desc) continue;

        let ignored = false;

        for (let cur: ViewDesc | null = desc; cur; cur = cur.parent) {
            if (cur.ignoreMutation(record)) {
                ignored = true;
                break;
            }
        }

        if (ignored || desc instanceof WidgetDesc || desc instanceof BreakDesc) continue;

        if (!(desc instanceof TextDesc) && (!desc.contentDOM || !desc.contentDOM.contains(target))) continue;

        const block = blockOf(desc);

        if (block) result.blocks.add(block);
        else result.full = true;
    }

    return result;
}

export function processMutations(view: EditorView, records: readonly MutationRecord[]): void {
    if (!records.length && !view.pendingBlocks.size && !view.pendingFull) return;

    const found = collectMutations(view, records);

    for (const block of found.blocks) view.pendingBlocks.add(block);

    if (found.full) view.pendingFull = true;

    if (view.composing) return;

    const blocks = Array.from(view.pendingBlocks);
    const full = view.pendingFull;

    view.pendingBlocks.clear();
    view.pendingFull = false;

    if (full) {
        view.rebuild();

        return;
    }

    readBlocks(view, blocks, null);
}

/* ---- composition ---------------------------------------------------------------------------- */

export function onCompositionStart(view: EditorView): void {
    const sel = view.state.selection;

    readSelection(view);

    if (!sel.empty && !sel.$from.sameParent(sel.$to)) {
        view.dispatch(view.state.tr.deleteSelection().setMeta('uiEvent', 'composition'));
    }

    const range = domSelectionRange(view);

    view.composing = true;
    view.composingBlock = range && isInside(view, range.focusNode) ? blockOf(ViewDesc.nearest(range.focusNode)) : null;
}

export function onCompositionEnd(view: EditorView): void {
    view.composing = false;
    view.composingBlock = null;

    processMutations(view, view.observer ? view.observer.takeRecords() : []);

    if (view.state.selection.visible) selectionToDOM(view);
}

/* ---- mouse ---------------------------------------------------------------------------------- */

function leafAt(view: EditorView, target: DOMNode): NodeDesc | null {
    for (let desc = ViewDesc.nearest(target, true); desc && desc !== view.docView; desc = desc.parent ?? undefined) {
        if (!(desc instanceof NodeDesc)) continue;

        const node = desc.nodeVal;

        if (node.isText) continue;

        if (node.isAtom) return NodeSelection.isSelectable(node) ? desc : null;

        return null;
    }

    return null;
}

export function onMouseDown(view: EditorView, event: MouseEvent): void {
    view.mouseDown = { leaf: null };
    view.lastPointer = Date.now();

    if (event.button !== 0) return;

    const doc = view.state.doc;

    if (event.detail >= 3) {
        const found = posAtCoords(view, { left: event.clientX, top: event.clientY });

        if (found) {
            const $pos = doc.resolve(found.pos);

            if ($pos.parent.inlineContent) {
                view.dispatch(view.state.tr.setSelection(TextSelection.create(doc, $pos.start(), $pos.end())).setMeta('pointer', true));
                event.preventDefault();

                return;
            }
        }
    }

    const desc = leafAt(view, event.target as DOMNode);

    if (!desc) return;

    const pos = desc.posBefore;
    const sel = view.state.selection;

    view.mouseDown.leaf = pos;

    if (!(sel instanceof NodeSelection && sel.from === pos)) view.dispatch(view.state.tr.setSelection(NodeSelection.create(doc, pos)).setMeta('pointer', true));

    if (view.editable && !view.hasFocus()) view.dom.focus({ preventScroll: true });
}

export function onMouseUp(view: EditorView): void {
    const down = view.mouseDown;

    view.mouseDown = null;
    view.lastPointer = Date.now();

    if (!down || down.leaf == null) return;

    const node = view.state.doc.nodeAt(down.leaf);
    const sel = view.state.selection;

    if (node && !(sel instanceof NodeSelection && sel.from === down.leaf)) view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, down.leaf)).setMeta('pointer', true));

    selectionToDOM(view, true);
}

function runOnContext(view: EditorView, prop: 'handleClickOn', pos: number, inside: number, event: MouseEvent): boolean {
    if (inside < 0) return false;

    const $pos = view.state.doc.resolve(inside);

    for (let i = $pos.depth + 1; i > 0; i--) {
        const node: Node | null = i > $pos.depth ? $pos.nodeAfter : $pos.node(i);

        if (!node) continue;

        const nodePos = i > $pos.depth ? inside : $pos.before(i);
        const direct = i > $pos.depth;

        if (view.someProp(prop, (f) => f(view, pos, node, nodePos, event, direct))) return true;
    }

    return false;
}

export function onClick(view: EditorView, event: MouseEvent): void {
    const found = posAtCoords(view, { left: event.clientX, top: event.clientY });

    if (!found) return;

    if (runOnContext(view, 'handleClickOn', found.pos, found.inside, event)) {
        event.preventDefault();

        return;
    }

    if (view.someProp('handleClick', (f) => f(view, found.pos, event))) event.preventDefault();
}

export function onDoubleClick(view: EditorView, event: MouseEvent): void {
    const found = posAtCoords(view, { left: event.clientX, top: event.clientY });

    if (!found) return;

    if (view.someProp('handleDoubleClick', (f) => f(view, found.pos, event))) event.preventDefault();
}
