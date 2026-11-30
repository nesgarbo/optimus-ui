import { createParagraphNear } from './commands';
import { Decoration, DecorationSet } from './decorations';
import { Fragment, Slice } from './model';
import type { Node, ResolvedPos } from './model';
import type { NodeType } from './schema';
import { keydownHandler } from './keymap';
import { NodeSelection, Plugin, Selection, TextSelection } from './state';
import type { Command, EditorState } from './state';
import type { Mapping } from './transform';
import { dropPoint } from './transform';
import type { EditorView } from './view';

/* ---- gap cursor -------------------------------------------------------------------------------- */

function needsGap(type: NodeType): boolean {
    return type.isAtom || !!type.spec.isolating || !!type.spec['createGapCursor'];
}

/**
 * Whether there is no text position directly before a position, so that a cursor placed there has
 * nothing to sit next to.
 */
function closedBefore($pos: ResolvedPos): boolean {
    for (let d = $pos.depth; d >= 0; d--) {
        const index = $pos.index(d);
        const parent = $pos.node(d);

        if (index === 0) {
            if (parent.type.spec.isolating) return true;

            continue;
        }

        for (let before: Node = parent.child(index - 1); ; before = before.lastChild!) {
            if ((before.childCount === 0 && !before.inlineContent) || needsGap(before.type)) return true;

            if (before.inlineContent) return false;
        }
    }

    return true;
}

function closedAfter($pos: ResolvedPos): boolean {
    for (let d = $pos.depth; d >= 0; d--) {
        const index = $pos.indexAfter(d);
        const parent = $pos.node(d);

        if (index === parent.childCount) {
            if (parent.type.spec.isolating) return true;

            continue;
        }

        for (let after: Node = parent.child(index); ; after = after.firstChild!) {
            if ((after.childCount === 0 && !after.inlineContent) || needsGap(after.type)) return true;

            if (after.inlineContent) return false;
        }
    }

    return true;
}

/**
 * A cursor between two blocks that cannot hold one - before or after an image, a rule, a table - at
 * the edge of the document or between two such blocks. The editor paints it itself; the browser has
 * no selection there.
 *
 * @group Interface
 */
export class GapCursor extends Selection {
    constructor($pos: ResolvedPos) {
        super($pos, $pos);
    }

    override get visible(): boolean {
        return false;
    }

    map(doc: Node, mapping: Mapping): Selection {
        const $pos = doc.resolve(mapping.map(this.head));

        return GapCursor.valid($pos) ? new GapCursor($pos) : Selection.near($pos);
    }

    override content(): Slice {
        return Slice.empty;
    }

    eq(other: Selection): boolean {
        return other instanceof GapCursor && other.head === this.head;
    }

    /**
     * Whether a gap cursor can be at a position: between blocks, closed off on both sides, and with a
     * textblock allowed to be created there.
     */
    static valid($pos: ResolvedPos): boolean {
        const parent = $pos.parent;

        if (parent.inlineContent || !closedBefore($pos) || !closedAfter($pos)) return false;

        const override = parent.type.spec['allowGapCursor'];

        if (override != null) return !!override;

        const deflt = parent.contentMatchAt($pos.index()).defaultType;

        return !!deflt && deflt.isTextblock;
    }

    /**
     * The position of the closest valid gap cursor from a position, in the given direction. With
     * `mustMove` the position itself does not count.
     */
    static findGapCursorFrom($pos: ResolvedPos, dir: number, mustMove = false): ResolvedPos | null {
        search: for (;;) {
            if (!mustMove && GapCursor.valid($pos)) return $pos;

            let pos = $pos.pos;
            let next: Node | null = null;

            // Scan up from the position for the closest sibling in the direction.
            for (let d = $pos.depth; ; d--) {
                const parent = $pos.node(d);

                if (dir > 0 ? $pos.indexAfter(d) < parent.childCount : $pos.index(d) > 0) {
                    next = parent.child(dir > 0 ? $pos.indexAfter(d) : $pos.index(d) - 1);

                    break;
                }

                if (d === 0) return null;

                pos += dir;

                const $cur = $pos.doc.resolve(pos);

                if (GapCursor.valid($cur)) return $cur;
            }

            // And down into it, looking for a position that is valid.
            for (;;) {
                const inside: Node | null = dir > 0 ? next!.firstChild : next!.lastChild;

                if (!inside) {
                    if (next!.isAtom && !next!.isText && !NodeSelection.isSelectable(next!)) {
                        $pos = $pos.doc.resolve(pos + next!.nodeSize * dir);
                        mustMove = false;

                        continue search;
                    }

                    break;
                }

                next = inside;
                pos += dir;

                const $cur = $pos.doc.resolve(pos);

                if (GapCursor.valid($cur)) return $cur;
            }

            return null;
        }
    }
}

function arrow(axis: 'horiz' | 'vert', dir: number): Command {
    const dirStr = axis === 'vert' ? (dir > 0 ? 'down' : 'up') : dir > 0 ? 'right' : 'left';

    return (state, dispatch, view) => {
        const sel = state.selection;
        let $start = dir > 0 ? sel.$to : sel.$from;
        let mustMove = sel.empty;

        if (sel instanceof TextSelection) {
            if (!view || !view.endOfTextblock(dirStr) || $start.depth === 0) return false;

            mustMove = false;
            $start = state.doc.resolve(dir > 0 ? $start.after() : $start.before());
        }

        const $found = GapCursor.findGapCursorFrom($start, dir, mustMove);

        if (!$found) return false;

        if (dispatch) dispatch(state.tr.setSelection(new GapCursor($found)));

        return true;
    };
}

const enterHandler: Command = (state, dispatch, view) => (state.selection instanceof GapCursor ? createParagraphNear(state, dispatch, view) : false);

const handleKeyDown = keydownHandler({
    ArrowLeft: arrow('horiz', -1),
    ArrowRight: arrow('horiz', 1),
    ArrowUp: arrow('vert', -1),
    ArrowDown: arrow('vert', 1),
    Enter: enterHandler
});

function handleClick(view: EditorView, pos: number, event: MouseEvent): boolean {
    if (!view || !view.editable) return false;

    const $pos = view.state.doc.resolve(pos);

    if (!GapCursor.valid($pos)) return false;

    const clickPos = view.posAtCoords({ left: event.clientX, top: event.clientY });
    const node = clickPos && clickPos.inside > -1 ? view.state.doc.nodeAt(clickPos.inside) : null;

    if (node && NodeSelection.isSelectable(node)) return false;

    view.dispatch(view.state.tr.setSelection(new GapCursor($pos)));

    return true;
}

/**
 * The textblock (with whatever wrappers it needs) a gap cursor opens when something is typed there.
 */
function textContext(state: EditorState, $pos: ResolvedPos): Fragment | null {
    const insert = $pos.parent.contentMatchAt($pos.index()).findWrapping(state.schema.nodes['text']);

    if (!insert) return null;

    let frag = Fragment.empty;

    for (let i = insert.length - 1; i >= 0; i--) frag = Fragment.from(insert[i].createAndFill(null, frag));

    return frag;
}

function handleTextInput(view: EditorView, _from: number, _to: number, text: string): boolean {
    const selection = view.state.selection;

    if (!(selection instanceof GapCursor)) return false;

    const { $from } = selection;
    const frag = textContext(view.state, $from);

    if (!frag) return false;

    const tr = view.state.tr.replace($from.pos, $from.pos, new Slice(frag, 0, 0));
    let inside = $from.pos;

    // Descend to the textblock that was created.
    for (let node: Node | null = frag.firstChild; node && !node.isTextblock; node = node.firstChild) inside++;

    inside++;

    tr.insertText(text, inside);
    tr.setSelection(TextSelection.create(tr.doc, inside + text.length));
    view.dispatch(tr.scrollIntoView());

    return true;
}

// When a composition starts while a gap cursor is active, an inline context for it has to exist
// straight away, or the browser aborts the composition when it moves the DOM selection.
function beforeInput(view: EditorView, event: InputEvent): boolean {
    if (event.inputType !== 'insertCompositionText' || !(view.state.selection instanceof GapCursor)) return false;

    const { $from } = view.state.selection;
    const frag = textContext(view.state, $from);

    if (!frag) return false;

    const tr = view.state.tr.replace($from.pos, $from.pos, new Slice(frag, 0, 0));

    tr.setSelection(Selection.near(tr.doc.resolve($from.pos + 1)));
    view.dispatch(tr);

    return false;
}

// A press on the editor's own padding, next to a block that cannot hold a cursor, puts a gap
// cursor there - the text positions around it would otherwise pull the caret elsewhere.
function mouseDown(view: EditorView, event: MouseEvent): boolean {
    if (!view.editable || event.target !== view.dom || event.button !== 0) return false;

    const found = view.posAtCoords({ left: event.clientX, top: event.clientY });

    if (!found || found.inside > -1) return false;

    const $pos = view.state.doc.resolve(found.pos);

    if (!GapCursor.valid($pos)) return false;

    event.preventDefault();
    view.dispatch(view.state.tr.setSelection(new GapCursor($pos)));
    view.focus();

    return true;
}

function drawGapCursor(state: EditorState): DecorationSet | null {
    if (!(state.selection instanceof GapCursor)) return null;

    const node = document.createElement('div');

    node.className = 'ProseMirror-gapcursor p-text-editor-gapcursor';

    return DecorationSet.create(state.doc, [Decoration.widget(state.selection.head, node, { key: 'gapcursor' })]);
}

/**
 * Creates the gap cursor plugin. It captures clicks near, and arrow key motion past, places that
 * have no ordinary cursor position, and makes a gap cursor selection for them. The cursor is drawn
 * as an element with the classes `ProseMirror-gapcursor` and `p-text-editor-gapcursor`.
 *
 * @group Function
 */
export function gapCursor(): Plugin {
    return new Plugin({
        props: {
            decorations: drawGapCursor,
            createSelectionBetween: (_view, $anchor, $head) => ($anchor.pos === $head.pos && GapCursor.valid($head) ? new GapCursor($head) : null),
            handleClick,
            handleKeyDown,
            handleTextInput,
            handleDOMEvents: { beforeinput: beforeInput, mousedown: mouseDown }
        }
    });
}

/* ---- drop cursor ------------------------------------------------------------------------------- */

/**
 * Options of the drop cursor.
 *
 * @group Interface
 */
export interface DropCursorOptions {
    /**
     * The color of the cursor. Defaults to black. Use false to apply no inline color and style it by
     * class only.
     */
    color?: string | false;
    /**
     * The precise width of the cursor in pixels. Defaults to 1.
     */
    width?: number;
    /**
     * A class name to add to the cursor element.
     */
    class?: string;
}

type DragHandlerName = 'dragover' | 'dragend' | 'drop' | 'dragleave' | 'mouseout';

class DropCursorView {
    private cursorPos: number | null = null;

    private element: HTMLElement | null = null;

    private timeout: ReturnType<typeof setTimeout> | undefined;

    private lastDragEvent: DragEvent | null = null;

    private readonly width: number;

    private readonly color: string | undefined;

    private readonly className: string | undefined;

    private readonly handlers: Array<{ name: DragHandlerName; handler: (event: Event) => void }>;

    constructor(
        private readonly view: EditorView,
        options: DropCursorOptions
    ) {
        this.width = options.width ?? 1;
        this.color = options.color === false ? undefined : options.color || 'black';
        this.className = options.class;

        const names: DragHandlerName[] = ['dragover', 'dragend', 'drop', 'dragleave', 'mouseout'];

        this.handlers = names.map((name) => {
            const handler = (event: Event): void => this[name](event as DragEvent);

            view.dom.addEventListener(name, handler);

            return { name, handler };
        });
    }

    destroy(): void {
        clearTimeout(this.timeout);
        this.setCursor(null);
        this.handlers.forEach(({ name, handler }) => this.view.dom.removeEventListener(name, handler));
    }

    update(view: EditorView, prevState: EditorState): void {
        if (this.cursorPos == null || prevState.doc === view.state.doc) return;

        if (this.cursorPos > view.state.doc.content.size) {
            this.setCursor(null);

            return;
        }

        // The document changed under a drag that is still going on: find the target again.
        if (this.lastDragEvent) {
            const target = this.computeTarget(this.lastDragEvent);

            if (target === this.cursorPos) this.updateOverlay();
            else this.setCursor(target);
        } else {
            this.updateOverlay();
        }
    }

    private setCursor(pos: number | null): void {
        if (pos === this.cursorPos) return;

        this.cursorPos = pos;

        if (pos == null) {
            this.element?.parentNode?.removeChild(this.element);
            this.element = null;
        } else {
            this.updateOverlay();
        }
    }

    private updateOverlay(): void {
        const view = this.view;
        const $pos = view.state.doc.resolve(this.cursorPos!);
        const isBlock = !$pos.parent.inlineContent;
        let rect: { left: number; right: number; top: number; bottom: number } | undefined;
        const editorRect = view.dom.getBoundingClientRect();
        const scaleX = editorRect.width / view.dom.offsetWidth || 1;
        const scaleY = editorRect.height / view.dom.offsetHeight || 1;

        if (isBlock) {
            const before = $pos.nodeBefore;
            const after = $pos.nodeAfter;

            if (before || after) {
                const dom = view.nodeDOM(this.cursorPos! - (before ? before.nodeSize : 0)) as Element | null;

                if (dom && dom.getBoundingClientRect) {
                    const nodeRect = dom.getBoundingClientRect();
                    let top = before ? nodeRect.bottom : nodeRect.top;

                    if (before && after) {
                        const next = view.nodeDOM(this.cursorPos!) as Element | null;

                        if (next && next.getBoundingClientRect) top = (top + next.getBoundingClientRect().top) / 2;
                    }

                    const halfWidth = (this.width / 2) * scaleY;

                    rect = { left: nodeRect.left, right: nodeRect.right, top: top - halfWidth, bottom: top + halfWidth };
                }
            }
        }

        if (!rect) {
            const coords = view.coordsAtPos(this.cursorPos!);
            const halfWidth = (this.width / 2) * scaleX;

            rect = { left: coords.left - halfWidth, right: coords.left + halfWidth, top: coords.top, bottom: coords.bottom };
        }

        const parent = (view.dom.offsetParent as HTMLElement | null) ?? document.body;

        if (!this.element) {
            this.element = parent.appendChild(document.createElement('div'));

            if (this.className) this.element.className = this.className;

            this.element.style.cssText = 'position: absolute; z-index: 50; pointer-events: none;';

            if (this.color) this.element.style.backgroundColor = this.color;
        }

        this.element.classList.toggle('prosemirror-dropcursor-block', isBlock);
        this.element.classList.toggle('prosemirror-dropcursor-inline', !isBlock);

        let parentLeft: number;
        let parentTop: number;

        if (parent === document.body && getComputedStyle(parent).position === 'static') {
            parentLeft = -window.pageXOffset;
            parentTop = -window.pageYOffset;
        } else {
            const parentRect = parent.getBoundingClientRect();
            const parentScaleX = parentRect.width / parent.offsetWidth || 1;
            const parentScaleY = parentRect.height / parent.offsetHeight || 1;

            parentLeft = parentRect.left - parent.scrollLeft * parentScaleX;
            parentTop = parentRect.top - parent.scrollTop * parentScaleY;
        }

        this.element.style.left = `${(rect.left - parentLeft) / scaleX}px`;
        this.element.style.top = `${(rect.top - parentTop) / scaleY}px`;
        this.element.style.width = `${(rect.right - rect.left) / scaleX}px`;
        this.element.style.height = `${(rect.bottom - rect.top) / scaleY}px`;
    }

    private scheduleRemoval(timeout: number): void {
        clearTimeout(this.timeout);
        this.timeout = setTimeout(() => this.setCursor(null), timeout);
    }

    private computeTarget(event: DragEvent): number | null {
        const view = this.view;
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });
        const node = pos && pos.inside >= 0 ? view.state.doc.nodeAt(pos.inside) : null;
        const disableDropCursor = node && node.type.spec['disableDropCursor'];
        const disabled = typeof disableDropCursor === 'function' ? disableDropCursor(view, pos, event) : disableDropCursor;

        if (!pos || disabled) return null;

        let target = pos.pos;

        if (view.dragging && view.dragging.slice) {
            const point = dropPoint(view.state.doc, target, view.dragging.slice);

            if (point != null) target = point;
        }

        return target;
    }

    dragover(event: DragEvent): void {
        if (!this.view.editable) return;

        this.lastDragEvent = event;

        const target = this.computeTarget(event);

        if (target != null) {
            this.setCursor(target);
            this.scheduleRemoval(5000);
        }
    }

    dragend(): void {
        this.lastDragEvent = null;
        this.scheduleRemoval(20);
    }

    drop(): void {
        this.lastDragEvent = null;
        this.scheduleRemoval(20);
    }

    dragleave(event: DragEvent): void {
        if (!this.view.dom.contains(event.relatedTarget as globalThis.Node | null)) this.setCursor(null);
    }

    mouseout(event: MouseEvent): void {
        if (this.cursorPos != null && !this.view.dom.contains(event.relatedTarget as globalThis.Node | null)) this.setCursor(null);
    }
}

/**
 * Creates a plugin that shows a thin line at the position where something dragged over the editor
 * would be dropped.
 *
 * Node specs may set `disableDropCursor` - a boolean, or a function given the view, the position and
 * the event - to turn the line off inside them.
 *
 * @group Function
 */
export function dropCursor(options: DropCursorOptions = {}): Plugin {
    return new Plugin({
        view: (view) => new DropCursorView(view, options)
    });
}
