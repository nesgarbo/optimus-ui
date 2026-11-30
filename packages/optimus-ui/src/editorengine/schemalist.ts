import { Fragment, NodeRange, Slice } from './model';
import type { Attrs, Node } from './model';
import type { NodeType } from './schema';
import { Selection } from './state';
import type { Command } from './state';
import { canJoin, canSplit, findWrapping, liftTarget } from './transform';
import type { Transform } from './transform';

type WrapSpec = { type: NodeType; attrs?: Attrs | null };

/**
 * A command that wraps the selection in a list of the given type and attributes. Without `dispatch`
 * it only reports whether that is possible.
 *
 * @group Function
 */
export function wrapInList(listType: NodeType, attrs: Attrs | null = null): Command {
    return (state, dispatch) => {
        const { $from, $to } = state.selection;
        const range = $from.blockRange($to);

        if (!range) return false;

        const tr = dispatch ? state.tr : null;

        if (!wrapRangeInList(tr, range, listType, attrs)) return false;

        if (dispatch) dispatch(tr!.scrollIntoView());

        return true;
    };
}

/**
 * Tries to wrap a range of nodes in a list of the given type. Returns true when that is possible.
 * With a transform, the wrapping is added to it; with null, it is only a query.
 *
 * @group Function
 */
export function wrapRangeInList(tr: Transform | null, range: NodeRange, listType: NodeType, attrs: Attrs | null = null): boolean {
    let doJoin = false;
    let outerRange = range;
    const doc = range.$from.doc;

    // When the range starts at the top of an item's content, wrapping would nest the list in the item
    // above: join with the previous sibling's list instead, if there is one.
    if (range.depth >= 2 && range.$from.node(range.depth - 1).type.compatibleContent(listType) && range.startIndex === 0) {
        if (range.$from.index(range.depth - 1) === 0) return false;

        const $insert = doc.resolve(range.start - 2);

        outerRange = new NodeRange($insert, $insert, range.depth);

        if (range.endIndex < range.parent.childCount) range = new NodeRange(range.$from, doc.resolve(range.$to.end(range.depth)), range.depth);

        doJoin = true;
    }

    const wrap = findWrapping(outerRange, listType, attrs, range);

    if (!wrap) return false;

    if (tr) doWrapInList(tr, range, wrap, doJoin, listType);

    return true;
}

function doWrapInList(tr: Transform, range: NodeRange, wrappers: readonly WrapSpec[], joinBefore: boolean, listType: NodeType): Transform {
    let content = Fragment.empty;

    for (let i = wrappers.length - 1; i >= 0; i--) content = Fragment.from(wrappers[i].type.create(wrappers[i].attrs, content));

    tr.replaceAround(range.start - (joinBefore ? 2 : 0), range.end, range.start, range.end, new Slice(content, 0, 0), wrappers.length);

    let found = 0;

    for (let i = 0; i < wrappers.length; i++) if (wrappers[i].type === listType) found = i + 1;

    const splitDepth = wrappers.length - found;
    let splitPos = range.start + wrappers.length - (joinBefore ? 2 : 0);
    const parent = range.parent;

    for (let i = range.startIndex, e = range.endIndex, first = true; i < e; i++, first = false) {
        if (!first && canSplit(tr.doc, splitPos, splitDepth)) {
            tr.split(splitPos, splitDepth);
            splitPos += 2 * splitDepth;
        }

        splitPos += parent.child(i).nodeSize;
    }

    return tr;
}

/**
 * A command that splits a non-empty textblock at the top level of a list item by also splitting
 * that list item. In an empty item it lifts the item out of the list instead.
 *
 * @group Function
 */
export function splitListItem(itemType: NodeType, itemAttrs?: Attrs | null): Command {
    return (state, dispatch) => {
        const { $from, $to } = state.selection;
        const node = (state.selection as { node?: { isBlock: boolean } }).node;

        if ((node && node.isBlock) || $from.depth < 2 || !$from.sameParent($to)) return false;

        const grandParent = $from.node(-1);

        if (grandParent.type !== itemType) return false;

        if ($from.parent.content.size === 0 && $from.node(-1).childCount === $from.indexAfter(-1)) {
            // An empty textblock that is the last in its item: lift it out of the item, and the list.
            if ($from.depth === 3 || $from.node(-3).type !== itemType || $from.index(-2) !== $from.node(-2).childCount - 1) return false;

            if (dispatch) {
                const depth = $from.depth;
                // The outermost node that holds nothing but the empty textblock goes, and a fresh
                // empty item takes its place after the outer item.
                const depthBefore = $from.index(-1) ? 1 : $from.index(-2) ? 2 : 3;
                const removeDepth = depth - (depthBefore - 1);
                const outerDepth = depth - 3;
                const outer = $from.node(outerDepth);
                const outerIndex = $from.index(outerDepth);
                let child: Node | null = null;

                // Rebuild the chain between the outer item and the removed node without the latter.
                if (removeDepth > outerDepth + 1) {
                    child = $from.node(removeDepth - 1).copy($from.node(removeDepth - 1).content.cutByIndex(0, $from.index(removeDepth - 1)));

                    for (let d = removeDepth - 2; d > outerDepth; d--) child = $from.node(d).copy($from.node(d).content.cutByIndex(0, $from.index(d)).addToEnd(child));
                }

                const kept = outer.content.cutByIndex(0, outerIndex);
                const trailing = outer.content.cutByIndex(outerIndex + 1, outer.childCount);
                const nodes: Node[] = [outer.copy(child ? kept.addToEnd(child) : kept), itemType.createAndFill()!];

                // Whatever followed the nested list inside the outer item becomes an item of its own.
                if (trailing.size) {
                    const rest = itemType.createAndFill(null, trailing);

                    if (rest) nodes.push(rest);
                }

                const start = $from.before(outerDepth);
                const tr = state.tr.replaceExact(start, $from.after(outerDepth), new Slice(Fragment.from(nodes), 0, 0));
                const fresh = start + nodes[0].nodeSize;
                let sel = -1;

                tr.doc.nodesBetween(fresh, tr.doc.content.size, (node, pos) => {
                    if (sel > -1) return false;

                    if (node.isTextblock && node.content.size === 0) sel = pos + 1;

                    return undefined;
                });

                if (sel > -1) tr.setSelection(Selection.near(tr.doc.resolve(sel)));

                dispatch(tr.scrollIntoView());
            }

            return true;
        }

        const nextType = $to.pos === $from.end() ? grandParent.contentMatchAt(0).defaultType : null;
        const tr = state.tr.delete($from.pos, $to.pos);
        const types: Array<WrapSpec | null> | undefined = nextType ? [itemAttrs ? { type: itemType, attrs: itemAttrs } : null, { type: nextType }] : undefined;

        if (!canSplit(tr.doc, $from.pos, 2, types)) return false;

        if (dispatch) dispatch(tr.split($from.pos, 2, types).scrollIntoView());

        return true;
    };
}

/**
 * Acts like `splitListItem`, but without resetting the set of active marks at the cursor.
 *
 * @group Function
 */
export function splitListItemKeepMarks(itemType: NodeType, itemAttrs?: Attrs | null): Command {
    const split = splitListItem(itemType, itemAttrs);

    return (state, dispatch) =>
        split(
            state,
            dispatch &&
                ((tr) => {
                    const marks = state.storedMarks || (state.selection.$to.parentOffset ? state.selection.$from.marks() : null);

                    if (marks) tr.ensureMarks(marks);

                    dispatch(tr);
                })
        );
}

/**
 * A command that lifts the list item around the selection up into a wrapping list - or, for a top
 * level item, out of the list into plain blocks.
 *
 * @group Function
 */
export function liftListItem(itemType: NodeType): Command {
    return (state, dispatch) => {
        const { $from, $to } = state.selection;
        const range = $from.blockRange($to, (node) => node.childCount > 0 && node.firstChild!.type === itemType);

        if (!range) return false;

        if (!dispatch) return true;

        // Inside a parent list the item goes to the outer list; otherwise it leaves the list.
        if ($from.node(range.depth - 1).type === itemType) return liftToOuterList(state, dispatch, itemType, range);

        return liftOutOfList(state, dispatch, range);
    };
}

function liftToOuterList(state: Parameters<Command>[0], dispatch: NonNullable<Parameters<Command>[1]>, itemType: NodeType, range: NodeRange): boolean {
    const tr = state.tr;
    const end = range.end;
    const endOfList = range.$to.end(range.depth);

    if (end < endOfList) {
        // There are siblings after the lifted items: make them children of the last lifted item.
        tr.replaceAround(end - 1, endOfList, end, endOfList, new Slice(Fragment.from(itemType.create(null, range.parent.copy())), 1, 0), 1);
        range = new NodeRange(tr.doc.resolve(range.$from.pos), tr.doc.resolve(endOfList), range.depth);
    }

    const target = liftTarget(range);

    if (target == null) return false;

    tr.lift(range, target);

    const $after = tr.doc.resolve(tr.mapping.map(end, -1) - 1);

    if (canJoin(tr.doc, $after.pos) && $after.nodeBefore!.type === $after.nodeAfter!.type) tr.join($after.pos);

    dispatch(tr.scrollIntoView());

    return true;
}

function liftOutOfList(state: Parameters<Command>[0], dispatch: NonNullable<Parameters<Command>[1]>, range: NodeRange): boolean {
    const tr = state.tr;
    const list = range.parent;

    // Merge the list items into a single big item.
    for (let pos = range.end, i = range.endIndex - 1, e = range.startIndex; i > e; i--) {
        pos -= list.child(i).nodeSize;
        tr.delete(pos - 1, pos + 1);
    }

    const $start = tr.doc.resolve(range.start);
    const item = $start.nodeAfter!;

    if (tr.mapping.map(range.end) !== range.start + item.nodeSize) return false;

    const atStart = range.startIndex === 0;
    const atEnd = range.endIndex === list.childCount;
    const parent = $start.node(-1);
    const indexBefore = $start.index(-1);

    if (!parent.canReplace(indexBefore + (atStart ? 0 : 1), indexBefore + 1, item.content.append(atEnd ? Fragment.empty : Fragment.from(list)))) return false;

    const start = $start.pos;
    const end = start + item.nodeSize;

    // Strip the surrounding list from the item, splitting the list where items stay on either side.
    tr.replaceAround(
        start - (atStart ? 1 : 0),
        end + (atEnd ? 1 : 0),
        start + 1,
        end - 1,
        new Slice((atStart ? Fragment.empty : Fragment.from(list.copy(Fragment.empty))).append(atEnd ? Fragment.empty : Fragment.from(list.copy(Fragment.empty))), atStart ? 0 : 1, atEnd ? 0 : 1),
        atStart ? 0 : 1
    );
    dispatch(tr.scrollIntoView());

    return true;
}

/**
 * A command that sinks the list item around the selection down into an inner list, nested in the
 * item before it.
 *
 * @group Function
 */
export function sinkListItem(itemType: NodeType): Command {
    return (state, dispatch) => {
        const { $from, $to } = state.selection;
        const range = $from.blockRange($to, (node) => node.childCount > 0 && node.firstChild!.type === itemType);

        if (!range) return false;

        const startIndex = range.startIndex;

        if (startIndex === 0) return false;

        const parent = range.parent;
        const nodeBefore = parent.child(startIndex - 1);

        if (nodeBefore.type !== itemType) return false;

        if (dispatch) {
            const nestedBefore = nodeBefore.lastChild && nodeBefore.lastChild.type === parent.type;
            const inner = Fragment.from(nestedBefore ? itemType.create() : null);
            const slice = new Slice(Fragment.from(itemType.create(null, Fragment.from(parent.type.create(null, inner)))), nestedBefore ? 3 : 1, 0);
            const before = range.start;
            const after = range.end;

            dispatch(state.tr.replaceAround(before - (nestedBefore ? 3 : 1), after, before, after, slice, 1).scrollIntoView());
        }

        return true;
    };
}
