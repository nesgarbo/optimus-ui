import { lift, liftListItem, NodeSelection, Selection, setBlockType, TextSelection, toggleMark, wrapInList, wrapIn } from '@openng/optimus-ui/editorengine';
import type { Command, EditorState, Mark, MarkType, Node as EditorNode, NodeType, Schema, Transaction } from '@openng/optimus-ui/editorengine';

export type BlockMarkName = 'bold' | 'italic' | 'underline' | 'strike' | 'code';

export interface BlockMarkState {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    code: boolean;
    link: boolean;
}

export const NO_MARKS: BlockMarkState = { bold: false, italic: false, underline: false, strike: false, code: false, link: false };

/**
 * Runs commands one after the other, each on the state the one before made, and folds the outcome into a single transaction, so that
 * an edit made of steps - take the block out of a list, then make it a heading - is one step of the history. A command that applies
 * and changes nothing is fine; one that does not apply ends the chain.
 */
export function chain(state: EditorState, ...commands: Command[]): Transaction | null {
    let current = state;
    let tr = null as Transaction | null;

    for (const command of commands) {
        let step = null as Transaction | null;

        if (!command(current, (t) => (step = t))) return null;

        if (!step) continue;

        if (tr) tr.appendTransaction(step);
        else tr = step;

        current = current.apply(step);
    }

    return tr;
}

/** Makes a command of a chain of commands. */
export function sequence(...commands: Command[]): Command {
    return (state, dispatch) => {
        const tr = chain(state, ...commands);

        if (!tr) return false;

        dispatch?.(tr.scrollIntoView());

        return true;
    };
}

/** A command that does nothing when it cannot apply, so that a chain goes on. */
function optional(command: Command): Command {
    return (state, dispatch, view) => {
        command(state, dispatch, view);

        return true;
    };
}

function depthOf(state: EditorState, type: NodeType | undefined): number {
    if (!type) return -1;

    const { $from } = state.selection;

    for (let depth = $from.depth; depth > 0; depth--) if ($from.node(depth).type === type) return depth;

    return -1;
}

const LISTS = ['bulletList', 'orderedList', 'taskList'] as const;
const ITEMS = ['listItem', 'taskItem'] as const;

/** The list the cursor is in, the nearest one, with its depth. */
function listAt(state: EditorState): { depth: number; node: EditorNode } | null {
    const { $from } = state.selection;

    for (let depth = $from.depth; depth > 0; depth--) {
        const node = $from.node(depth);

        if ((LISTS as readonly string[]).includes(node.type.name)) return { depth, node };
    }

    return null;
}

/** Takes the block with the cursor out of every list around it. */
const leaveLists: Command = (state, dispatch) => {
    let current = state;
    let tr = null as Transaction | null;

    for (let i = 0; i < 8 && listAt(current); i++) {
        const item = ITEMS.map((name) => current.schema.nodes[name]).find((type) => depthOf(current, type) > 0);
        let step = null as Transaction | null;

        if (!item || !liftListItem(item)(current, (t) => (step = t)) || !step) return false;

        if (tr) tr.appendTransaction(step);
        else tr = step;

        current = current.apply(step);
    }

    if (!tr) return true;

    dispatch?.(tr);

    return true;
};

function toParagraph(schema: Schema): Command {
    return (state, dispatch, view) => {
        const { $from } = state.selection;

        return $from.parent.type === schema.nodes['paragraph'] ? true : setBlockType(schema.nodes['paragraph'])(state, dispatch, view);
    };
}

/** Makes the list the cursor is in, or the block with the cursor, a list of a kind: it takes the block out of the list it is in, or changes its kind. */
function toggleList(schema: Schema, name: (typeof LISTS)[number]): Command {
    const listType = schema.nodes[name];
    const itemType = schema.nodes[name === 'taskList' ? 'taskItem' : 'listItem'];

    return (state, dispatch) => {
        const current = listAt(state);

        if (current?.node.type === listType) return leaveLists(state, dispatch);

        if (current) {
            if (dispatch) {
                const tr = state.tr;
                const start = state.selection.$from.before(current.depth);

                // The items of a list of another kind are the same blocks: only their kind changes, in place.
                tr.setNodeMarkup(start, listType);
                current.node.forEach((item, offset) => {
                    if (item.type !== itemType) tr.setNodeMarkup(start + 1 + offset, itemType, itemType.spec.attrs ? { checked: false } : null);
                });
                dispatch(tr.scrollIntoView());
            }

            return true;
        }

        return sequence(toParagraph(schema), wrapInList(listType))(state, dispatch);
    };
}

function toggleQuote(schema: Schema): Command {
    const quote = schema.nodes['blockquote'];

    return (state, dispatch, view) => {
        if (depthOf(state, quote) > 0) return lift(state, dispatch);

        return sequence(leaveLists, wrapIn(quote))(state, dispatch, view);
    };
}

function toggleBlockType(type: NodeType, attrs: Record<string, unknown> | null, paragraph: NodeType): Command {
    return (state, dispatch, view) => {
        const { $from } = state.selection;
        const active = $from.parent.type === type && Object.entries(attrs ?? {}).every(([key, value]) => $from.parent.attrs[key] === value);

        return sequence(leaveLists, setBlockType(active ? paragraph : type, active ? null : attrs))(state, dispatch, view);
    };
}

/** Puts a block in the document: in place of an empty paragraph, or after the block with the cursor, with a paragraph after it to go on typing in. */
export function insertBlock(node: EditorNode): Command {
    return (state, dispatch) => {
        const { $from } = state.selection;
        const paragraph = state.schema.nodes['paragraph'];
        const top = $from.depth === 0 ? ($from.nodeAfter ? $from.index(0) : $from.index(0) - 1) : $from.index(0);
        const doc = state.doc;

        if (top < 0 || top >= doc.childCount) return false;

        const current = doc.child(top);
        let start = 0;

        for (let i = 0; i < top; i++) start += doc.child(i).nodeSize;

        const replaceable = current.type === paragraph && current.childCount === 0;
        const from = replaceable ? start : start + current.nodeSize;
        const to = replaceable ? start + current.nodeSize : from;
        const next = doc.maybeChild(top + 1);
        const needsParagraph = !next || !next.isTextblock;

        if (dispatch) {
            const tr = state.tr;
            const nodes = needsParagraph ? [node, paragraph.create()] : [node];

            tr.replaceWith(from, to, nodes);

            // The cursor goes to the start of the text that follows the block.
            tr.setSelection(Selection.near(tr.doc.resolve(Math.min(from + node.nodeSize + 1, tr.doc.content.size)), 1));
            dispatch(tr.scrollIntoView());
        }

        return true;
    };
}

/** The command that makes the block with the cursor a block of the kind a slash entry has the id of; `null` for an id it does not know. */
export function blockKindCommand(schema: Schema, id: string): Command | null {
    const { paragraph, heading, codeBlock, horizontalRule } = schema.nodes;

    switch (id) {
        case 'paragraph':
            return sequence(optional(leaveLists), optional(liftQuote(schema)), toParagraph(schema));
        case 'heading1':
        case 'heading2':
        case 'heading3':
            return toggleBlockType(heading, { level: Number(id.slice(-1)) }, paragraph);
        case 'bulletList':
        case 'orderedList':
        case 'taskList':
            return toggleList(schema, id);
        case 'blockquote':
            return toggleQuote(schema);
        case 'codeBlock':
            return toggleBlockType(codeBlock, null, paragraph);
        case 'divider':
            return insertBlock(horizontalRule.create());
        default:
            return null;
    }
}

function liftQuote(schema: Schema): Command {
    return (state, dispatch) => (depthOf(state, schema.nodes['blockquote']) > 0 ? lift(state, dispatch) : false);
}

/** Whether a mark is on the selection: on all of it, or - at a cursor - on what is typed next. */
function markActive(state: EditorState, type: MarkType | undefined): boolean {
    if (!type) return false;

    const { from, to, empty, $from } = state.selection;

    return empty ? !!type.isInSet(state.storedMarks || $from.marks()) : state.doc.rangeHasMark(from, to, type);
}

export function markStateOf(state: EditorState): BlockMarkState {
    const { marks } = state.schema;

    return {
        bold: markActive(state, marks['bold']),
        italic: markActive(state, marks['italic']),
        underline: markActive(state, marks['underline']),
        strike: markActive(state, marks['strike']),
        code: markActive(state, marks['code']),
        link: markActive(state, marks['link'])
    };
}

export function toggleMarkNamed(schema: Schema, name: BlockMarkName): Command {
    return (state, dispatch, view) => toggleMark(schema.marks[name])(state, dispatch, view);
}

/** The range of the link around a cursor, or the selection. */
function linkRange(state: EditorState): { from: number; to: number } | null {
    const type = state.schema.marks['link'];
    const { $from, empty, from, to } = state.selection;

    if (!empty) return { from, to };

    const mark = type.isInSet($from.marks());

    if (!mark) return null;

    const parentStart = $from.start();
    const runs: { start: number; end: number; linked: boolean }[] = [];

    $from.parent.forEach((child, offset) => {
        const found = type.isInSet(child.marks);

        runs.push({ start: parentStart + offset, end: parentStart + offset + child.nodeSize, linked: !!found && found.attrs['href'] === mark.attrs['href'] });
    });

    const index = runs.findIndex((run) => run.linked && run.start <= $from.pos && $from.pos <= run.end);

    if (index < 0) return null;

    let first = index;
    let last = index;

    while (first > 0 && runs[first - 1].linked) first--;

    while (last < runs.length - 1 && runs[last + 1].linked) last++;

    return { from: runs[first].start, to: runs[last].end };
}

/** The address of the link on the selection, if there is one. */
export function linkHref(state: EditorState): string | null {
    const type = state.schema.marks['link'];
    const { $from, empty, from, to } = state.selection;

    if (empty) return (type.isInSet(state.storedMarks || $from.marks())?.attrs['href'] as string | undefined) ?? null;

    let href: string | null = null;

    state.doc.nodesBetween(from, to, (node) => {
        if (href) return false;

        const mark = type.isInSet(node.marks);

        if (mark) href = mark.attrs['href'] as string;

        return true;
    });

    return href;
}

export function setLink(href: string): Command {
    return (state, dispatch) => {
        const type = state.schema.marks['link'];
        const range = linkRange(state);

        if (!range || range.from === range.to) return false;

        if (dispatch) {
            const mark: Mark = type.create({ href });
            const tr = state.tr.removeMark(range.from, range.to, type).addMark(range.from, range.to, mark);

            dispatch(tr);
        }

        return true;
    };
}

export const unsetLink: Command = (state, dispatch) => {
    const range = linkRange(state);

    if (!range) return false;

    dispatch?.(state.tr.removeMark(range.from, range.to, state.schema.marks['link']));

    return true;
};

/** Swaps the top level block with the cursor with the one before it or after it. */
export function moveBlockBy(by: -1 | 1): Command {
    return (state, dispatch) => {
        const { selection, doc } = state;
        const { $from } = selection;
        const index = $from.index(0);
        const target = index + by;

        if (target < 0 || target >= doc.childCount) return true;

        const first = Math.min(index, target);
        let start = 0;

        for (let i = 0; i < first; i++) start += doc.child(i).nodeSize;

        const a = doc.child(first);
        const b = doc.child(first + 1);
        const tr = state.tr.replaceWith(start, start + a.nodeSize + b.nodeSize, [b, a]);
        const moved = by === 1 ? start + b.nodeSize : start;

        if (selection instanceof NodeSelection) {
            // A block selected as a whole (a picture, a divider) has no offset inside it: the selection follows the block.
            tr.setSelection(NodeSelection.create(tr.doc, moved));
        } else if ($from.depth === 0) {
            tr.setSelection(Selection.near(tr.doc.resolve(Math.min(moved + 1, tr.doc.content.size))));
        } else {
            // The cursor goes with its block, at the same offset inside it.
            const offset = $from.pos - $from.start(1) + 1;

            tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(moved + offset, tr.doc.content.size))));
        }

        dispatch?.(tr.scrollIntoView());

        return true;
    };
}

/**
 * Moves the top level block at a position to before the block at another, counting the blocks as they are now: `moveBlockTo(0, 3)`
 * puts the first block after the third, and `moveBlockTo(2, 0)` puts the third first. A position past the last means the end.
 */
export function moveBlockTo(from: number, before: number): Command {
    return (state, dispatch) => {
        const doc = state.doc;
        const count = doc.childCount;
        const target = Math.min(Math.max(before, 0), count);

        if (from < 0 || from >= count || target === from || target === from + 1) return false;

        const offsets: number[] = [];

        doc.forEach((_node, offset) => offsets.push(offset));

        const node = doc.child(from);
        const start = offsets[from];
        const tr = state.tr.delete(start, start + node.nodeSize);
        // Deleting moves what was after the block up by its size.
        const at = (target >= count ? doc.content.size : offsets[target]) - (target > from ? node.nodeSize : 0);

        tr.insert(at, node);
        tr.setSelection(node.isTextblock || node.childCount ? Selection.near(tr.doc.resolve(Math.min(at + 1, tr.doc.content.size))) : NodeSelection.create(tr.doc, at));

        dispatch?.(tr.scrollIntoView());

        return true;
    };
}

/** Puts an empty paragraph after the top level block at an index, with the cursor in it. */
export function addParagraphAfter(index: number): Command {
    return (state, dispatch) => {
        const doc = state.doc;

        if (index < 0 || index >= doc.childCount) return false;

        let at = 0;

        for (let i = 0; i <= index; i++) at += doc.child(i).nodeSize;

        const empty = doc.child(index);

        // An empty paragraph is already a place to type: the cursor goes in it.
        if (empty.type.name === 'paragraph' && empty.childCount === 0) {
            dispatch?.(state.tr.setSelection(TextSelection.create(doc, at - empty.nodeSize + 1)));

            return true;
        }

        if (dispatch) {
            const tr = state.tr.insert(at, state.schema.nodes['paragraph'].create());

            tr.setSelection(TextSelection.create(tr.doc, at + 1));
            dispatch(tr.scrollIntoView());
        }

        return true;
    };
}

/** Removes the top level block at an index, and leaves a paragraph if it was the only one. */
export function removeBlock(index: number): Command {
    return (state, dispatch) => {
        const doc = state.doc;

        if (index < 0 || index >= doc.childCount) return false;

        let start = 0;

        for (let i = 0; i < index; i++) start += doc.child(i).nodeSize;

        if (dispatch) {
            const node = doc.child(index);
            const tr = state.tr.delete(start, start + node.nodeSize);

            if (tr.doc.childCount === 0) tr.insert(0, state.schema.nodes['paragraph'].create());

            tr.setSelection(Selection.near(tr.doc.resolve(Math.min(start, tr.doc.content.size))));
            dispatch(tr.scrollIntoView());
        }

        return true;
    };
}

/** Puts a copy of the top level block at an index after it. */
export function duplicateBlock(index: number): Command {
    return (state, dispatch) => {
        const doc = state.doc;

        if (index < 0 || index >= doc.childCount) return false;

        let at = 0;

        for (let i = 0; i <= index; i++) at += doc.child(i).nodeSize;

        dispatch?.(state.tr.insert(at, doc.child(index)).scrollIntoView());

        return true;
    };
}
