import { DOMSerializer, DOMParser as ModelDOMParser } from './dom';
import { Fragment, Slice } from './model';
import type { Node, ResolvedPos } from './model';
import { NodeSelection, Selection } from './state';
import { dropPoint } from './transform';
import { NodeDesc, ViewDesc } from './view-desc';
import { posAtCoords, readSelection } from './view-selection';
import type { EditorView } from './view';

const SLICE_ATTR = 'data-p-slice';

export function serializeForClipboard(view: EditorView, slice: Slice): { html: string; text: string } {
    const doc = view.dom.ownerDocument;
    const wrap = doc.createElement('div');

    DOMSerializer.fromSchema(view.state.schema).serializeFragment(slice.content, { document: doc }, wrap);
    wrap.firstElementChild?.setAttribute(SLICE_ATTR, `${slice.openStart} ${slice.openEnd}`);

    const text = view.someProp('clipboardTextSerializer', (f) => f(slice, view)) || slice.content.textBetween(0, slice.content.size, '\n\n');

    return { html: wrap.innerHTML, text };
}

function textToSlice(view: EditorView, text: string, $context: ResolvedPos): Slice | null {
    const schema = view.state.schema;
    const paragraph = schema.nodes['paragraph'];
    const hardBreak = schema.nodes['hardBreak'];

    if (!text) return null;

    if (!paragraph || $context.parent.type.spec.code) return new Slice(Fragment.from(schema.text(text)), 0, 0);

    const blocks: Node[] = [];

    for (const chunk of text.split(/(?:\r\n?|\n){2,}/)) {
        if (!chunk) continue;

        const lines = chunk.split(/\r\n?|\n/);
        const inline: Node[] = [];

        lines.forEach((line, i) => {
            if (i && hardBreak) inline.push(hardBreak.create());

            const value = i && !hardBreak ? ' ' + line : line;

            if (value) inline.push(schema.text(value));
        });

        const block = paragraph.createAndFill(null, Fragment.from(inline));

        if (block) blocks.push(block);
    }

    return blocks.length ? Slice.maxOpen(Fragment.from(blocks)) : null;
}

/**
 * Turns what a paste or a drop carries into a slice, or null when there is nothing to insert.
 */
export function parseClipboard(view: EditorView, html: string, text: string, $context: ResolvedPos): Slice | null {
    const schema = view.state.schema;
    let slice: Slice | null = null;

    if ($context.parent.type.spec.code) {
        let plain = text;

        if (!plain && html) plain = new window.DOMParser().parseFromString(html, 'text/html').body.textContent || '';

        return plain ? new Slice(Fragment.from(schema.text(plain)), 0, 0) : null;
    }

    if (html) {
        const transformed = view.someProp('transformPastedHTML', (f) => f(html, view)) || html;
        const dom = new window.DOMParser().parseFromString(transformed, 'text/html').body;
        const parser = view.someProp('domParser', (p) => p) || ModelDOMParser.fromSchema(schema);

        slice = parser.parseSlice(dom, { preserveWhitespace: false, context: $context });

        const marker = dom.querySelector(`[${SLICE_ATTR}]`);

        if (marker && slice.size) {
            const [openStart, openEnd] = (marker.getAttribute(SLICE_ATTR) || '').split(' ').map(Number);

            if (Number.isInteger(openStart) && Number.isInteger(openEnd)) slice = new Slice(slice.content, Math.min(openStart, slice.openStart), Math.min(openEnd, slice.openEnd));
        }

        if (!slice.size) slice = null;
    }

    if (!slice) slice = textToSlice(view, text, $context);

    if (!slice) return null;

    view.someProp('transformPasted', (f) => {
        slice = f(slice!, view);
    });

    return slice;
}

/* ---- copy, cut, paste ----------------------------------------------------------------------- */

export function onCopy(view: EditorView, event: ClipboardEvent): void {
    readSelection(view);

    const sel = view.state.selection;
    const data = event.clipboardData;

    if (sel.empty || !data) return;

    const { html, text } = serializeForClipboard(view, sel.content());

    event.preventDefault();
    data.clearData();
    data.setData('text/html', html);
    data.setData('text/plain', text);

    if (event.type === 'cut') view.dispatch(view.state.tr.deleteSelection().scrollIntoView().setMeta('uiEvent', 'cut'));
}

export function onPaste(view: EditorView, event: ClipboardEvent): void {
    const data = event.clipboardData;

    if (!data) return;

    event.preventDefault();
    readSelection(view);

    const html = view.shiftKey ? '' : data.getData('text/html');
    const text = data.getData('text/plain');
    const slice = parseClipboard(view, html, text, view.state.selection.$from);

    if (!slice) {
        if (data.files && data.files.length) view.someProp('handlePaste', (f) => f(view, event, Slice.empty));

        return;
    }

    if (view.someProp('handlePaste', (f) => f(view, event, slice))) return;

    view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView().setMeta('paste', true).setMeta('uiEvent', 'paste'));
}

/* ---- drag and drop -------------------------------------------------------------------------- */

function copyModifier(event: DragEvent): boolean {
    return /Mac|iPhone|iPad/.test(navigator.platform) ? event.altKey : event.ctrlKey;
}

export function onDragStart(view: EditorView, event: DragEvent): void {
    const data = event.dataTransfer;

    if (!data) return;

    const sel = view.state.selection;
    const found = sel.empty ? null : posAtCoords(view, { left: event.clientX, top: event.clientY });

    if (found && found.pos >= sel.from && found.pos <= (sel instanceof NodeSelection ? sel.to - 1 : sel.to)) {
        // dragging what is selected
    } else if (view.mouseDown && view.mouseDown.leaf != null) {
        // the mousedown already selected the node
    } else if (event.target instanceof Element) {
        const desc = ViewDesc.nearest(event.target, true);

        if (desc instanceof NodeDesc && desc !== view.docView && desc.nodeVal.type.spec.draggable) view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, desc.posBefore)));
    }

    const selection = view.state.selection;

    if (selection.empty) return;

    const slice = selection.content();
    const { html, text } = serializeForClipboard(view, slice);

    data.clearData();
    data.setData('text/html', html);
    data.setData('text/plain', text);
    data.effectAllowed = 'copyMove';
    view.dragging = { slice, move: true };
}

export function onDragEnd(view: EditorView): void {
    view.dragging = null;
}

export function onDragOver(view: EditorView, event: DragEvent): void {
    if (view.editable) event.preventDefault();
}

export function onDrop(view: EditorView, event: DragEvent): void {
    const data = event.dataTransfer;

    if (!data) return;

    const dragging = view.dragging;

    view.dragging = null;

    const eventPos = posAtCoords(view, { left: event.clientX, top: event.clientY });

    if (!eventPos) return;

    const $context = view.state.doc.resolve(eventPos.pos);
    const slice = dragging ? dragging.slice : parseClipboard(view, data.getData('text/html'), data.getData('text/plain'), $context);
    const moved = !!(dragging && dragging.move && !copyModifier(event));

    if (view.someProp('handleDrop', (f) => f(view, event, slice || Slice.empty, moved))) {
        event.preventDefault();

        return;
    }

    if (!slice) return;

    event.preventDefault();

    const insertPos = dropPoint(view.state.doc, eventPos.pos, slice) ?? eventPos.pos;
    const tr = view.state.tr;

    if (moved) tr.deleteSelection();

    const mapped = tr.mapping.map(insertPos);
    const single = slice.openStart === 0 && slice.openEnd === 0 && slice.content.childCount === 1 ? slice.content.firstChild! : null;
    const before = tr.doc;

    if (single) tr.replaceRangeWith(mapped, mapped, single);
    else tr.replaceRange(mapped, mapped, slice);

    if (tr.doc.eq(before)) return;

    const $pos = tr.doc.resolve(mapped);

    if (single && NodeSelection.isSelectable(single) && $pos.nodeAfter && $pos.nodeAfter.sameMarkup(single)) {
        tr.setSelection(new NodeSelection($pos));
    } else {
        const end = Math.min(tr.insertEnd ?? mapped, tr.doc.content.size);

        tr.setSelection(Selection.between($pos, tr.doc.resolve(end)));
    }

    view.focus();
    view.dispatch(tr.setMeta('uiEvent', 'drop').setMeta('pointer', true));
}
