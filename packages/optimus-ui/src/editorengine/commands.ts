import { Fragment, ReplaceError, Slice } from './model';
import type { Attrs, Node, NodeRange, ResolvedPos } from './model';
import type { ContentMatch } from './content';
import type { MarkType, NodeType } from './schema';
import { AllSelection, NodeSelection, Selection, TextSelection } from './state';
import type { Command, EditorState, Transaction } from './state';
import { canJoin, canSplit, findWrapping, joinPoint, liftTarget } from './transform';

type Dispatch = (tr: Transaction) => void;

interface PosRange {
    $from: ResolvedPos;
    $to: ResolvedPos;
}

function cursorOf(selection: Selection): ResolvedPos | null {
    return (selection as { $cursor?: ResolvedPos | null }).$cursor ?? null;
}

/**
 * The ranges of a selection. Only selections made of several ranges (a block of table cells)
 * declare any; every other selection is a single range.
 */
function rangesOf(selection: Selection): readonly PosRange[] {
    return (selection as { ranges?: readonly PosRange[] }).ranges ?? [{ $from: selection.$from, $to: selection.$to }];
}

/**
 * Removes a range exactly, or answers null when that would leave the parent invalid. Unlike
 * `Transform.delete`, never widens or fits the deletion.
 */
function exactDelete(state: EditorState, from: number, to: number): Transaction | null {
    const tr = state.tr;

    try {
        tr.replaceExact(from, to, Slice.empty);
    } catch (error) {
        if (error instanceof ReplaceError || error instanceof RangeError) return null;

        throw error;
    }

    return tr.docChanged && tr.doc.content.size < state.doc.content.size ? tr : null;
}

/**
 * Delete the selection, if there is one.
 *
 * @group Command
 */
export const deleteSelection: Command = (state, dispatch) => {
    if (state.selection.empty) return false;

    if (dispatch) dispatch(state.tr.deleteSelection().scrollIntoView());

    return true;
};

function atBlockStart(state: EditorState, view?: { endOfTextblock(dir: 'backward', state?: EditorState): boolean }): ResolvedPos | null {
    const $cursor = cursorOf(state.selection);

    if (!$cursor || (view ? !view.endOfTextblock('backward', state) : $cursor.parentOffset > 0)) return null;

    return $cursor;
}

function atBlockEnd(state: EditorState, view?: { endOfTextblock(dir: 'forward', state?: EditorState): boolean }): ResolvedPos | null {
    const $cursor = cursorOf(state.selection);

    if (!$cursor || (view ? !view.endOfTextblock('forward', state) : $cursor.parentOffset < $cursor.parent.content.size)) return null;

    return $cursor;
}

function textblockAt(node: Node, side: 'start' | 'end', only = false): boolean {
    for (let scan: Node | null = node; scan; scan = side === 'start' ? scan.firstChild : scan.lastChild) {
        if (scan.isTextblock) return true;

        if (only && scan.childCount !== 1) return false;
    }

    return false;
}

function findCutBefore($pos: ResolvedPos): ResolvedPos | null {
    if (!($pos.parent.type.spec as { isolating?: boolean }).isolating) {
        for (let i = $pos.depth - 1; i >= 0; i--) {
            if ($pos.index(i) > 0) return $pos.doc.resolve($pos.before(i + 1));

            if (($pos.node(i).type.spec as { isolating?: boolean }).isolating) break;
        }
    }

    return null;
}

function findCutAfter($pos: ResolvedPos): ResolvedPos | null {
    if (!($pos.parent.type.spec as { isolating?: boolean }).isolating) {
        for (let i = $pos.depth - 1; i >= 0; i--) {
            const parent = $pos.node(i);

            if ($pos.index(i) + 1 < parent.childCount) return $pos.doc.resolve($pos.after(i + 1));

            if ((parent.type.spec as { isolating?: boolean }).isolating) break;
        }
    }

    return null;
}

function isIsolating(node: Node): boolean {
    return !!(node.type.spec as { isolating?: boolean }).isolating;
}

function joinMaybeClear(state: EditorState, $pos: ResolvedPos, dispatch?: Dispatch): boolean {
    const before = $pos.nodeBefore;
    const after = $pos.nodeAfter;
    const index = $pos.index();

    if (!before || !after || !before.type.compatibleContent(after.type)) return false;

    if (!before.content.size && $pos.parent.canReplace(index - 1, index)) {
        if (dispatch) dispatch(state.tr.delete($pos.pos - before.nodeSize, $pos.pos).scrollIntoView());

        return true;
    }

    if (!$pos.parent.canReplace(index, index + 1) || !(after.isTextblock || canJoin(state.doc, $pos.pos))) return false;

    if (dispatch) dispatch(state.tr.join($pos.pos).scrollIntoView());

    return true;
}

/**
 * Removes or reduces the barrier between two blocks: join them, wrap the second into the first, lift
 * the second out, or move its text into the last textblock of the first.
 */
function deleteBarrier(state: EditorState, $cut: ResolvedPos, dispatch: Dispatch | undefined, dir: number): boolean {
    const before = $cut.nodeBefore!;
    const after = $cut.nodeAfter!;
    const isolated = isIsolating(before) || isIsolating(after);

    if (!isolated && joinMaybeClear(state, $cut, dispatch)) return true;

    const canDelAfter = !isolated && $cut.parent.canReplace($cut.index(), $cut.index() + 1);
    let match: ContentMatch;
    let conn: readonly NodeType[] | null;

    if (canDelAfter && (conn = (match = before.contentMatchAt(before.childCount)).findWrapping(after.type)) && match.matchType(conn[0] || after.type)?.validEnd) {
        if (dispatch) {
            const end = $cut.pos + after.nodeSize;
            let wrap = Fragment.empty;

            for (let i = conn.length - 1; i >= 0; i--) wrap = Fragment.from(conn[i].create(null, wrap));

            wrap = Fragment.from(before.copy(wrap));

            const tr = state.tr.replaceAround($cut.pos - 1, end, $cut.pos, end, new Slice(wrap, 1, 0), conn.length);
            const $joinAt = tr.doc.resolve(end + 2 * conn.length);

            if ($joinAt.nodeAfter && $joinAt.nodeAfter.type === before.type && canJoin(tr.doc, $joinAt.pos)) tr.join($joinAt.pos);

            dispatch(tr.scrollIntoView());
        }

        return true;
    }

    const selAfter = isIsolating(after) || (dir > 0 && isolated) ? null : Selection.findFrom($cut, 1);
    const range = selAfter && selAfter.$from.blockRange(selAfter.$to);
    const target = range && liftTarget(range);

    if (range && target != null && target >= $cut.depth) {
        if (dispatch) dispatch(state.tr.lift(range, target).scrollIntoView());

        return true;
    }

    if (canDelAfter && textblockAt(after, 'start', true) && textblockAt(before, 'end')) {
        let at = before;
        const wrap: Node[] = [];

        for (;;) {
            wrap.push(at);

            if (at.isTextblock) break;

            at = at.lastChild!;
        }

        let afterText = after;
        let afterDepth = 1;

        for (; !afterText.isTextblock; afterText = afterText.firstChild!) afterDepth++;

        if (at.canReplace(at.childCount, at.childCount, afterText.content)) {
            if (dispatch) {
                let end = Fragment.empty;

                for (let i = wrap.length - 1; i >= 0; i--) end = Fragment.from(wrap[i].copy(end));

                const tr = state.tr.replaceAround($cut.pos - wrap.length, $cut.pos + after.nodeSize, $cut.pos + afterDepth, $cut.pos + after.nodeSize - afterDepth, new Slice(end, wrap.length, 0), 0);

                dispatch(tr.scrollIntoView());
            }

            return true;
        }
    }

    return false;
}

/**
 * If the selection is empty and at the start of a textblock, try to reduce the distance between that
 * block and the one before it: join them if they can be joined, otherwise move the block closer to
 * the other one in the tree by lifting it out of its parent or moving it into a parent of the
 * previous block. Uses the view, if given, for bidi-aware start-of-textblock detection.
 *
 * @group Command
 */
export const joinBackward: Command = (state, dispatch, view) => {
    const $cursor = atBlockStart(state, view);

    if (!$cursor) return false;

    const $cut = findCutBefore($cursor);

    // Nothing before this block: try to lift it out instead.
    if (!$cut) {
        const range = $cursor.blockRange();
        const target = range && liftTarget(range);

        if (!range || target == null) return false;

        if (dispatch) dispatch(state.tr.lift(range, target).scrollIntoView());

        return true;
    }

    const before = $cut.nodeBefore!;

    if (deleteBarrier(state, $cut, dispatch, -1)) return true;

    // An empty block below a block that can be selected: delete the empty one and select the other.
    if ($cursor.parent.content.size === 0 && (textblockAt(before, 'end') || NodeSelection.isSelectable(before))) {
        for (let depth = $cursor.depth; ; depth--) {
            const del = exactDelete(state, $cursor.before(depth), $cursor.after(depth));

            if (del) {
                if (dispatch) {
                    del.setSelection(
                        textblockAt(before, 'end')
                            ? (Selection.findFrom(del.doc.resolve(del.mapping.map($cut.pos, -1)), -1) ?? Selection.near(del.doc.resolve(del.mapping.map($cut.pos, -1)), -1))
                            : NodeSelection.create(del.doc, $cut.pos - before.nodeSize)
                    );
                    dispatch(del.scrollIntoView());
                }

                return true;
            }

            if (depth === 1 || $cursor.node(depth - 1).childCount > 1) break;
        }
    }

    // The node before is an atom: delete it.
    if (before.isAtom && $cut.depth === $cursor.depth - 1) {
        if (dispatch) dispatch(state.tr.delete($cut.pos - before.nodeSize, $cut.pos).scrollIntoView());

        return true;
    }

    return false;
};

function joinTextblocksAround(state: EditorState, $cut: ResolvedPos, dispatch?: Dispatch): boolean {
    let beforeText = $cut.nodeBefore!;
    let beforePos = $cut.pos - 1;

    for (; !beforeText.isTextblock; beforePos--) {
        if (isIsolating(beforeText)) return false;

        const child = beforeText.lastChild;

        if (!child) return false;

        beforeText = child;
    }

    let afterText = $cut.nodeAfter!;
    let afterPos = $cut.pos + 1;

    for (; !afterText.isTextblock; afterPos++) {
        if (isIsolating(afterText)) return false;

        const child = afterText.firstChild;

        if (!child) return false;

        afterText = child;
    }

    const tr = exactDelete(state, beforePos, afterPos);

    if (!tr) return false;

    if (dispatch) {
        tr.setSelection(TextSelection.create(tr.doc, beforePos));
        dispatch(tr.scrollIntoView());
    }

    return true;
}

/**
 * A more limited form of `joinBackward` that only tries to join the current textblock to the one
 * before it, if the cursor is at the start of a textblock.
 *
 * @group Command
 */
export const joinTextblockBackward: Command = (state, dispatch, view) => {
    const $cursor = atBlockStart(state, view);

    if (!$cursor) return false;

    const $cut = findCutBefore($cursor);

    return $cut ? joinTextblocksAround(state, $cut, dispatch) : false;
};

/**
 * A more limited form of `joinForward` that only tries to join the current textblock to the one
 * after it, if the cursor is at the end of a textblock.
 *
 * @group Command
 */
export const joinTextblockForward: Command = (state, dispatch, view) => {
    const $cursor = atBlockEnd(state, view);

    if (!$cursor) return false;

    const $cut = findCutAfter($cursor);

    return $cut ? joinTextblocksAround(state, $cut, dispatch) : false;
};

/**
 * When the selection is empty and at the start of a textblock, select the node before that
 * textblock, if possible. Meant as the fall-back after `joinBackward` when the schema does not allow
 * deletion at the selected point.
 *
 * @group Command
 */
export const selectNodeBackward: Command = (state, dispatch, view) => {
    const { $head, empty } = state.selection;
    let $cut: ResolvedPos | null = $head;

    if (!empty) return false;

    if ($head.parent.isTextblock) {
        if (view ? !view.endOfTextblock('backward', state) : $head.parentOffset > 0) return false;

        $cut = findCutBefore($head);
    }

    const node = $cut && $cut.nodeBefore;

    if (!$cut || !node || !NodeSelection.isSelectable(node)) return false;

    if (dispatch) dispatch(state.tr.setSelection(NodeSelection.create(state.doc, $cut.pos - node.nodeSize)).scrollIntoView());

    return true;
};

/**
 * If the selection is empty and the cursor is at the end of a textblock, try to reduce or remove the
 * boundary between that block and the one after it, either by joining them or by moving the other
 * block closer to this one in the tree structure.
 *
 * @group Command
 */
export const joinForward: Command = (state, dispatch, view) => {
    const $cursor = atBlockEnd(state, view);

    if (!$cursor) return false;

    const $cut = findCutAfter($cursor);

    if (!$cut) return false;

    const after = $cut.nodeAfter!;

    if (deleteBarrier(state, $cut, dispatch, 1)) return true;

    // An empty block above a block that can be selected: delete the empty one and select the other.
    if ($cursor.parent.content.size === 0 && (textblockAt(after, 'start') || NodeSelection.isSelectable(after))) {
        const del = exactDelete(state, $cursor.before(), $cursor.after());

        if (del) {
            if (dispatch) {
                const at = del.mapping.map($cut.pos);

                del.setSelection(textblockAt(after, 'start') ? (Selection.findFrom(del.doc.resolve(at), 1) ?? Selection.near(del.doc.resolve(at), 1)) : NodeSelection.create(del.doc, at));
                dispatch(del.scrollIntoView());
            }

            return true;
        }
    }

    if (after.isAtom && $cut.depth === $cursor.depth - 1) {
        if (dispatch) dispatch(state.tr.delete($cut.pos, $cut.pos + after.nodeSize).scrollIntoView());

        return true;
    }

    return false;
};

/**
 * When the selection is empty and at the end of a textblock, select the node coming after that
 * textblock, if possible. Meant as the fall-back after `joinForward`.
 *
 * @group Command
 */
export const selectNodeForward: Command = (state, dispatch, view) => {
    const { $head, empty } = state.selection;
    let $cut: ResolvedPos | null = $head;

    if (!empty) return false;

    if ($head.parent.isTextblock) {
        if (view ? !view.endOfTextblock('forward', state) : $head.parentOffset < $head.parent.content.size) return false;

        $cut = findCutAfter($head);
    }

    const node = $cut && $cut.nodeAfter;

    if (!$cut || !node || !NodeSelection.isSelectable(node)) return false;

    if (dispatch) dispatch(state.tr.setSelection(NodeSelection.create(state.doc, $cut.pos)).scrollIntoView());

    return true;
};

/**
 * Join the selected block or, if there is a text selection, the closest ancestor block of the
 * selection that can be joined, with the sibling above it.
 *
 * @group Command
 */
export const joinUp: Command = (state, dispatch) => {
    const sel = state.selection;
    const nodeSel = sel instanceof NodeSelection;
    let point: number | undefined;

    if (nodeSel) {
        if (sel.node.isTextblock || !canJoin(state.doc, sel.from)) return false;

        point = sel.from;
    } else {
        point = joinPoint(state.doc, sel.from, -1);

        if (point == null) return false;
    }

    if (dispatch) {
        const tr = state.tr.join(point);

        if (nodeSel) tr.setSelection(NodeSelection.create(tr.doc, point - state.doc.resolve(point).nodeBefore!.nodeSize));

        dispatch(tr.scrollIntoView());
    }

    return true;
};

/**
 * Join the selected block, or the closest ancestor of the selection that can be joined, with the
 * sibling after it.
 *
 * @group Command
 */
export const joinDown: Command = (state, dispatch) => {
    const sel = state.selection;
    let point: number | undefined;

    if (sel instanceof NodeSelection) {
        if (sel.node.isTextblock || !canJoin(state.doc, sel.to)) return false;

        point = sel.to;
    } else {
        point = joinPoint(state.doc, sel.to, 1);

        if (point == null) return false;
    }

    if (dispatch) dispatch(state.tr.join(point).scrollIntoView());

    return true;
};

/**
 * Lift the selected block, or the closest ancestor block of the selection that can be lifted, out of
 * its parent node.
 *
 * @group Command
 */
export const lift: Command = (state, dispatch) => {
    const { $from, $to } = state.selection;
    const range = $from.blockRange($to);
    const target = range && liftTarget(range);

    if (!range || target == null) return false;

    if (dispatch) dispatch(state.tr.lift(range, target).scrollIntoView());

    return true;
};

/**
 * If the selection is in a node whose type has a truthy `code` property in its spec, replace the
 * selection with a newline character.
 *
 * @group Command
 */
export const newlineInCode: Command = (state, dispatch) => {
    const { $head, $anchor } = state.selection;

    if (!($head.parent.type.spec as { code?: boolean }).code || !$head.sameParent($anchor)) return false;

    if (dispatch) dispatch(state.tr.insertText('\n').scrollIntoView());

    return true;
};

function defaultBlockAt(match: ContentMatch): NodeType | null {
    for (let i = 0; i < match.edgeCount; i++) {
        const edge = match.edge(i).type;

        if (edge.isTextblock && !edge.hasRequiredAttrs()) return edge;
    }

    return null;
}

/**
 * When the selection is in a node with a truthy `code` property in its spec, create a default block
 * after the code block, and move the cursor there.
 *
 * @group Command
 */
export const exitCode: Command = (state, dispatch) => {
    const { $head, $anchor } = state.selection;

    if (!($head.parent.type.spec as { code?: boolean }).code || !$head.sameParent($anchor)) return false;

    const above = $head.node(-1);
    const after = $head.indexAfter(-1);
    const type = defaultBlockAt(above.contentMatchAt(after));

    if (!type || !above.canReplaceWith(after, after, type)) return false;

    if (dispatch) {
        const pos = $head.after();
        const tr = state.tr.replaceWith(pos, pos, type.createAndFill()!);

        tr.setSelection(Selection.near(tr.doc.resolve(pos), 1));
        dispatch(tr.scrollIntoView());
    }

    return true;
};

/**
 * If a block node is selected, create an empty paragraph before (if it is its parent's first child)
 * or after it.
 *
 * @group Command
 */
export const createParagraphNear: Command = (state, dispatch) => {
    const sel = state.selection;
    const { $from, $to } = sel;

    if (sel instanceof AllSelection || $from.parent.inlineContent || $to.parent.inlineContent) return false;

    const type = defaultBlockAt($to.parent.contentMatchAt($to.indexAfter()));

    if (!type || !type.isTextblock) return false;

    if (dispatch) {
        const side = (!$from.parentOffset && $to.index() < $to.parent.childCount ? $from : $to).pos;
        const tr = state.tr.insert(side, type.createAndFill()!);

        tr.setSelection(TextSelection.create(tr.doc, side + 1));
        dispatch(tr.scrollIntoView());
    }

    return true;
};

/**
 * If the cursor is in an empty textblock that can be lifted, lift the block.
 *
 * @group Command
 */
export const liftEmptyBlock: Command = (state, dispatch) => {
    const $cursor = cursorOf(state.selection);

    if (!$cursor || $cursor.parent.content.size) return false;

    if ($cursor.depth > 1 && $cursor.after() !== $cursor.end(-1)) {
        const before = $cursor.before();

        if (canSplit(state.doc, before)) {
            if (dispatch) dispatch(state.tr.split(before).scrollIntoView());

            return true;
        }
    }

    const range = $cursor.blockRange();
    const target = range && liftTarget(range);

    if (!range || target == null) return false;

    if (dispatch) dispatch(state.tr.lift(range, target).scrollIntoView());

    return true;
};

type SplitSpec = { type: NodeType; attrs?: Attrs | null } | null;

/**
 * A variant of `splitBlock` that uses a custom function to determine the type of the newly split off
 * block.
 *
 * @group Function
 */
export function splitBlockAs(splitNode?: (node: Node, atEnd: boolean, $from: ResolvedPos) => { type: NodeType; attrs?: Attrs | null } | null): Command {
    return (state, dispatch) => {
        const sel = state.selection;

        if (sel instanceof NodeSelection && sel.node.isBlock) {
            const { $from } = sel;

            if (!$from.parentOffset || !canSplit(state.doc, $from.pos)) return false;

            if (dispatch) dispatch(state.tr.split($from.pos).scrollIntoView());

            return true;
        }

        if (!sel.$from.depth) return false;

        const tr = state.tr;

        if (!sel.empty && (sel instanceof TextSelection || sel instanceof AllSelection)) tr.deleteSelection();

        const { $from } = tr.selection;
        const mapFrom = tr.mapping.maps.length;
        const types: SplitSpec[] = [];
        let splitDepth = 0;
        let deflt: NodeType | null = null;
        let atEnd = false;
        let atStart = false;

        for (let d = $from.depth; ; d--) {
            const node = $from.node(d);

            if (node.isBlock) {
                atEnd = $from.end(d) === $from.pos + ($from.depth - d);
                atStart = $from.start(d) === $from.pos - ($from.depth - d);
                deflt = defaultBlockAt($from.node(d - 1).contentMatchAt($from.indexAfter(d - 1)));

                const splitType = splitNode && splitNode($from.parent, atEnd, $from);

                types.unshift(splitType || (atEnd && deflt ? { type: deflt } : null));
                splitDepth = d;

                break;
            }

            if (d === 1) return false;

            types.unshift(null);
        }

        const splitPos = $from.pos;
        let can = canSplit(tr.doc, splitPos, types.length, types);

        if (!can) {
            types[0] = deflt ? { type: deflt } : null;
            can = canSplit(tr.doc, splitPos, types.length, types);
        }

        if (!can) return false;

        tr.split(splitPos, types.length, types);

        if (!atEnd && atStart && $from.node(splitDepth).type !== deflt) {
            const mapping = tr.mapping.slice(mapFrom);
            const first = mapping.map($from.before(splitDepth));
            const $first = tr.doc.resolve(first);

            if (deflt && $from.node(splitDepth - 1).canReplaceWith($first.index(), $first.index() + 1, deflt)) tr.setNodeMarkup(first, deflt);
        }

        if (dispatch) dispatch(tr.scrollIntoView());

        return true;
    };
}

/**
 * Split the parent block of the selection. If the selection is a text selection, also delete its
 * content.
 *
 * @group Command
 */
export const splitBlock: Command = splitBlockAs();

/**
 * Acts like `splitBlock`, but without resetting the set of active marks at the cursor.
 *
 * @group Command
 */
export const splitBlockKeepMarks: Command = (state, dispatch) =>
    splitBlock(
        state,
        dispatch &&
            ((tr) => {
                const marks = state.storedMarks || (state.selection.$to.parentOffset ? state.selection.$from.marks() : null);

                if (marks) tr.ensureMarks(marks);

                dispatch(tr);
            })
    );

/**
 * Move the selection to the node wrapping the current selection, if any. Never selects the document.
 *
 * @group Command
 */
export const selectParentNode: Command = (state, dispatch) => {
    const { $from, to } = state.selection;
    const same = $from.sharedDepth(to);

    if (same === 0) return false;

    const pos = $from.before(same);

    if (dispatch) dispatch(state.tr.setSelection(NodeSelection.create(state.doc, pos)));

    return true;
};

/**
 * Select the whole document.
 *
 * @group Command
 */
export const selectAll: Command = (state, dispatch) => {
    if (dispatch) dispatch(state.tr.setSelection(new AllSelection(state.doc)));

    return true;
};

function selectTextblockSide(side: number): Command {
    return (state, dispatch) => {
        const sel = state.selection;
        const $pos = side < 0 ? sel.$from : sel.$to;
        let depth = $pos.depth;

        while ($pos.node(depth).isInline) {
            if (!depth) return false;

            depth--;
        }

        if (!$pos.node(depth).isTextblock) return false;

        if (dispatch) dispatch(state.tr.setSelection(TextSelection.create(state.doc, side < 0 ? $pos.start(depth) : $pos.end(depth))));

        return true;
    };
}

/**
 * Moves the cursor to the start of the current textblock.
 *
 * @group Command
 */
export const selectTextblockStart: Command = selectTextblockSide(-1);

/**
 * Moves the cursor to the end of the current textblock.
 *
 * @group Command
 */
export const selectTextblockEnd: Command = selectTextblockSide(1);

/**
 * Wrap the selection in a node of the given type with the given attributes.
 *
 * @group Function
 */
export function wrapIn(nodeType: NodeType, attrs: Attrs | null = null): Command {
    return (state, dispatch) => {
        const { $from, $to } = state.selection;
        const range: NodeRange | null = $from.blockRange($to);
        const wrapping = range && findWrapping(range, nodeType, attrs);

        if (!range || !wrapping) return false;

        if (dispatch) dispatch(state.tr.wrap(range, wrapping).scrollIntoView());

        return true;
    };
}

/**
 * A command that tries to set the selected textblocks to the given node type with the given
 * attributes.
 *
 * @group Function
 */
export function setBlockType(nodeType: NodeType, attrs: Attrs | null = null): Command {
    return (state, dispatch) => {
        const ranges = rangesOf(state.selection);
        let applicable = false;

        for (let i = 0; i < ranges.length && !applicable; i++) {
            const from = ranges[i].$from.pos;
            const to = ranges[i].$to.pos;

            state.doc.nodesBetween(from, to, (node, pos) => {
                if (applicable) return false;

                if (!node.isTextblock || node.hasMarkup(nodeType, attrs)) return;

                if (node.type === nodeType) {
                    applicable = true;
                } else {
                    const $pos = state.doc.resolve(pos);
                    const index = $pos.index();

                    applicable = $pos.parent.canReplaceWith(index, index + 1, nodeType);
                }
            });
        }

        if (!applicable) return false;

        if (dispatch) {
            const tr = state.tr;

            for (const range of ranges) tr.setBlockType(range.$from.pos, range.$to.pos, nodeType, attrs);

            dispatch(tr.scrollIntoView());
        }

        return true;
    };
}

function markApplies(doc: Node, ranges: readonly PosRange[], type: MarkType, enterAtoms: boolean): boolean {
    for (const { $from, $to } of ranges) {
        let can = $from.depth === 0 ? doc.inlineContent && doc.type.allowsMarkType(type) : false;

        doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
            if (can || (!enterAtoms && node.isAtom && node.isInline && pos >= $from.pos && pos + node.nodeSize <= $to.pos)) return false;

            can = node.inlineContent && node.type.allowsMarkType(type);
        });

        if (can) return true;
    }

    return false;
}

function removeInlineAtoms(ranges: readonly PosRange[]): PosRange[] {
    const result: PosRange[] = [];

    for (const range of ranges) {
        let { $from } = range;
        const { $to } = range;

        $from.doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
            if (node.isAtom && node.content.size && node.isInline && pos >= $from.pos && pos + node.nodeSize <= $to.pos) {
                if (pos + 1 > $from.pos) result.push({ $from, $to: $from.doc.resolve(pos + 1) });

                $from = $from.doc.resolve(pos + 1 + node.content.size);

                return false;
            }

            return undefined;
        });

        if ($from.pos < $to.pos) result.push({ $from, $to });
    }

    return result;
}

/**
 * Options of `toggleMark`.
 *
 * @group Interface
 */
export interface ToggleMarkOptions {
    /**
     * Whether the mark is removed when any of the selection has it (the default), rather than only
     * when all of it does.
     */
    removeWhenPresent?: boolean;
    /**
     * Whether the mark is also applied to the content of inline atoms (the default).
     */
    enterInlineAtoms?: boolean;
    /**
     * Whether whitespace at the edges of the selection is marked too. Off by default.
     */
    includeWhitespace?: boolean;
}

/**
 * A command that toggles the given mark. Returns false when the selection does not support the
 * mark. The mark is removed if any mark of that type exists in the selection, and added otherwise. An
 * empty selection toggles the stored marks instead of a range of the document.
 *
 * @group Function
 */
export function toggleMark(markType: MarkType, attrs: Attrs | null = null, options?: ToggleMarkOptions): Command {
    const removeWhenPresent = (options && options.removeWhenPresent) !== false;
    const enterAtoms = (options && options.enterInlineAtoms) !== false;
    const dropSpace = !(options && options.includeWhitespace);

    return (state, dispatch) => {
        const { empty } = state.selection;
        const $cursor = cursorOf(state.selection);
        let ranges = rangesOf(state.selection);

        if ((empty && !$cursor) || !markApplies(state.doc, ranges, markType, enterAtoms)) return false;

        if (dispatch) {
            if ($cursor) {
                if (markType.isInSet(state.storedMarks || $cursor.marks())) dispatch(state.tr.removeStoredMark(markType));
                else dispatch(state.tr.addStoredMark(markType.create(attrs)));
            } else {
                const tr = state.tr;
                let add: boolean;

                if (!enterAtoms) ranges = removeInlineAtoms(ranges);

                if (removeWhenPresent) {
                    add = !ranges.some((r) => state.doc.rangeHasMark(r.$from.pos, r.$to.pos, markType));
                } else {
                    add = !ranges.every((r) => {
                        let missing = false;

                        tr.doc.nodesBetween(r.$from.pos, r.$to.pos, (node, pos, parent) => {
                            if (missing) return false;

                            missing = !markType.isInSet(node.marks) && !!parent && parent.type.allowsMarkType(markType) && !(node.isText && /^\s*$/.test(node.textBetween(Math.max(0, r.$from.pos - pos), Math.min(node.nodeSize, r.$to.pos - pos))));

                            return undefined;
                        });

                        return !missing;
                    });
                }

                for (const { $from, $to } of ranges) {
                    if (!add) {
                        tr.removeMark($from.pos, $to.pos, markType);
                    } else {
                        let from = $from.pos;
                        let to = $to.pos;
                        const start = $from.nodeAfter;
                        const end = $to.nodeBefore;
                        const spaceStart = dropSpace && start && start.isText ? /^\s*/.exec(start.text!)![0].length : 0;
                        const spaceEnd = dropSpace && end && end.isText ? /\s*$/.exec(end.text!)![0].length : 0;

                        if (from + spaceStart < to) {
                            from += spaceStart;
                            to -= spaceEnd;
                        }

                        tr.addMark(from, to, markType.create(attrs));
                    }
                }

                dispatch(tr.scrollIntoView());
            }
        }

        return true;
    };
}

function wrapDispatchForJoin(dispatch: Dispatch, isJoinable: (before: Node, after: Node) => boolean): Dispatch {
    return (tr) => {
        if (!tr.docChanged) return dispatch(tr);

        // The ranges, in final document coordinates, that the transaction changed.
        const ranges: number[] = [];

        for (const map of tr.mapping.maps) {
            for (let j = 0; j < ranges.length; j++) ranges[j] = map.map(ranges[j]);

            let diff = 0;

            for (let i = 0; i < map.ranges.length; i += 3) {
                const start = map.ranges[i] + diff;

                ranges.push(start, start + map.ranges[i + 2]);
                diff += map.ranges[i + 2] - map.ranges[i + 1];
            }
        }

        // The joinable points inside those ranges, found by checking the boundaries of their parents.
        const joinable: number[] = [];

        for (let i = 0; i < ranges.length; i += 2) {
            const from = ranges[i];
            const to = ranges[i + 1];
            const $from = tr.doc.resolve(from);
            const depth = $from.sharedDepth(to);
            const parent = $from.node(depth);

            for (let index = $from.indexAfter(depth), pos = $from.after(depth + 1); pos <= to; ++index) {
                const after = parent.maybeChild(index);

                if (!after) break;

                if (index && joinable.indexOf(pos) === -1) {
                    const before = parent.child(index - 1);

                    if (before.type === after.type && isJoinable(before, after)) joinable.push(pos);
                }

                pos += after.nodeSize;
            }
        }

        joinable.sort((a, b) => a - b);

        for (let i = joinable.length - 1; i >= 0; i--) if (canJoin(tr.doc, joinable[i])) tr.join(joinable[i]);

        dispatch(tr);
    };
}

/**
 * Wraps a command so that, when it leaves two joinable nodes next to each other, those are joined.
 * Nodes are joinable when they have the same type and the predicate accepts them - or, given a list
 * of names, when their type name is in it.
 *
 * @group Function
 */
export function autoJoin(command: Command, isJoinable: readonly string[] | ((before: Node, after: Node) => boolean)): Command {
    const canJoinNodes: (before: Node, after: Node) => boolean = Array.isArray(isJoinable) ? (node) => (isJoinable as readonly string[]).indexOf(node.type.name) > -1 : (isJoinable as (before: Node, after: Node) => boolean);

    return (state, dispatch, view) => command(state, dispatch && wrapDispatchForJoin(dispatch, canJoinNodes), view);
}

/**
 * Combine a number of commands into a single one that calls them one by one until one returns true.
 *
 * @group Function
 */
export function chainCommands(...commands: readonly Command[]): Command {
    return (state, dispatch, view) => {
        for (const command of commands) if (command(state, dispatch, view)) return true;

        return false;
    };
}

const backspace = chainCommands(deleteSelection, joinBackward, selectNodeBackward);
const del = chainCommands(deleteSelection, joinForward, selectNodeForward);

/**
 * A basic keymap with the bindings that are not specific to a schema: Enter, Mod-Enter, Backspace,
 * Delete and Mod-a.
 *
 * @group Variable
 */
export const pcBaseKeymap: Record<string, Command> = {
    Enter: chainCommands(newlineInCode, createParagraphNear, liftEmptyBlock, splitBlock),
    'Mod-Enter': exitCode,
    Backspace: backspace,
    'Mod-Backspace': backspace,
    'Shift-Backspace': backspace,
    Delete: del,
    'Mod-Delete': del,
    'Mod-a': selectAll
};

/**
 * A copy of `pcBaseKeymap` that also binds Ctrl-h like Backspace, Ctrl-d like Delete, Alt-Backspace
 * like Ctrl-Backspace, and Ctrl-Alt-Backspace, Alt-Delete and Alt-d like Ctrl-Delete.
 *
 * @group Variable
 */
export const macBaseKeymap: Record<string, Command> = {
    'Ctrl-h': pcBaseKeymap['Backspace'],
    'Alt-Backspace': pcBaseKeymap['Mod-Backspace'],
    'Ctrl-d': pcBaseKeymap['Delete'],
    'Ctrl-Alt-Backspace': pcBaseKeymap['Mod-Delete'],
    'Alt-Delete': pcBaseKeymap['Mod-Delete'],
    'Alt-d': pcBaseKeymap['Mod-Delete'],
    'Ctrl-a': selectTextblockStart,
    'Ctrl-e': selectTextblockEnd,
    ...pcBaseKeymap
};

const isMacPlatform = typeof navigator !== 'undefined' && /Mac|iP(hone|[oa]d)/.test(navigator.platform);

/**
 * `pcBaseKeymap` or `macBaseKeymap`, depending on the detected platform.
 *
 * @group Variable
 */
export const baseKeymap: Record<string, Command> = isMacPlatform ? macBaseKeymap : pcBaseKeymap;
