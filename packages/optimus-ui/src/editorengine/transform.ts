import { Fragment, Mark, Node, NodeRange, ReplaceError, ResolvedPos, Slice } from './model';
import type { Attrs } from './model';
import type { MarkType, NodeType } from './schema';

const DEL_SIDE = 1;

/**
 * Where positions go when a range of the document is replaced. Each range is a triple of the start
 * in the old document, the old size and the new size.
 *
 * @group Interface
 */
export class StepMap {
    static empty = new StepMap([]);

    constructor(readonly ranges: readonly number[]) {}

    map(pos: number, assoc = 1): number {
        return this.mapInner(pos, assoc).pos;
    }

    mapResult(pos: number, assoc = 1): { pos: number; deleted: boolean } {
        return this.mapInner(pos, assoc);
    }

    private mapInner(pos: number, assoc: number): { pos: number; deleted: boolean } {
        let diff = 0;

        for (let i = 0; i < this.ranges.length; i += 3) {
            const start = this.ranges[i];

            if (start > pos) break;

            const oldSize = this.ranges[i + 1];
            const newSize = this.ranges[i + 2];
            const end = start + oldSize;

            if (pos <= end) {
                const side = !oldSize ? assoc : pos === start ? -1 : pos === end ? 1 : assoc;
                const result = start + diff + (side < 0 ? 0 : newSize);
                let del = 0;

                if (oldSize && (assoc < 0 ? pos !== start : pos !== end)) del |= DEL_SIDE;

                return { pos: result, deleted: del > 0 };
            }

            diff += newSize - oldSize;
        }

        return { pos: pos + diff, deleted: false };
    }
}

/**
 * A pipeline of step maps: maps a position through every edit a transaction made.
 *
 * @group Interface
 */
export class Mapping {
    constructor(readonly maps: StepMap[] = []) {}

    map(pos: number, assoc = 1): number {
        for (const map of this.maps) pos = map.map(pos, assoc);

        return pos;
    }

    mapResult(pos: number, assoc = 1): { pos: number; deleted: boolean } {
        let deleted = false;

        for (const map of this.maps) {
            const result = map.mapResult(pos, assoc);

            pos = result.pos;
            deleted ||= result.deleted;
        }

        return { pos, deleted };
    }

    slice(from = 0, to: number = this.maps.length): Mapping {
        return new Mapping(this.maps.slice(from, to));
    }
}

/**
 * Where a node can be inserted at or around a position: the position itself, or the edge of the
 * closest ancestor that accepts it.
 *
 * @group Function
 */
export function insertPoint(doc: Node, pos: number, nodeType: NodeType): number | null {
    const $pos = doc.resolve(pos);

    if ($pos.parent.canReplaceWith($pos.index(), $pos.index(), nodeType)) return pos;

    if ($pos.parentOffset === 0) {
        for (let d = $pos.depth - 1; d >= 0; d--) {
            const index = $pos.index(d);

            if ($pos.node(d).canReplaceWith(index, index, nodeType)) return $pos.before(d + 1);

            if (index > 0) return null;
        }
    }

    if ($pos.parentOffset === $pos.parent.content.size) {
        for (let d = $pos.depth - 1; d >= 0; d--) {
            const index = $pos.indexAfter(d);

            if ($pos.node(d).canReplaceWith(index, index, nodeType)) return $pos.after(d + 1);

            if (index < $pos.node(d).childCount) return null;
        }
    }

    return null;
}

/**
 * Where an item dragged to `pos` may be dropped, or null.
 *
 * @group Function
 */
export function dropPoint(doc: Node, pos: number, slice: Slice): number | null {
    const $pos = doc.resolve(pos);

    if (!slice.content.size) return pos;

    let content: Fragment | null = slice.content;

    for (let i = 0; i < slice.openStart; i++) content = content!.firstChild!.content;

    for (let pass = 1; pass <= (slice.openStart === 0 && slice.size ? 2 : 1); pass++) {
        for (let d = $pos.depth; d >= 0; d--) {
            const bias = d === $pos.depth ? 0 : $pos.pos <= ($pos.start(d + 1) + $pos.end(d + 1)) / 2 ? -1 : 1;
            const insertPos = $pos.index(d) + (bias > 0 ? 1 : 0);
            const parent = $pos.node(d);
            let fits = false;

            if (pass === 1) {
                fits = parent.canReplace(insertPos, insertPos, content!);
            } else {
                const wrapping = parent.contentMatchAt(insertPos).findWrapping(content!.firstChild!.type);

                fits = !!wrapping && parent.canReplaceWith(insertPos, insertPos, wrapping[0]);
            }

            if (fits) return bias === 0 ? $pos.pos : bias < 0 ? $pos.before(d + 1) : $pos.after(d + 1);
        }
    }

    return null;
}

function canCut(node: Node, start: number, end: number): boolean {
    return (start === 0 || node.canReplace(start, node.childCount)) && (end === node.childCount || node.canReplace(0, end));
}

/**
 * The depth a range of blocks can be lifted out to, or null.
 *
 * @group Function
 */
export function liftTarget(range: NodeRange): number | null {
    const parent = range.parent;
    const content = parent.content.cutByIndex(range.startIndex, range.endIndex);

    for (let depth = range.depth; ; --depth) {
        const node = range.$from.node(depth);
        const index = range.$from.index(depth);
        const endIndex = range.$to.indexAfter(depth);

        if (depth < range.depth && node.canReplace(index, endIndex, content)) return depth;

        if (depth === 0 || (node.type.spec as any).isolating || !canCut(node, index, endIndex)) break;
    }

    return null;
}

/**
 * Whether the node at `pos` can be split, `depth` levels up.
 *
 * @group Function
 */
export function canSplit(doc: Node, pos: number, depth = 1, typesAfter?: ReadonlyArray<{ type: NodeType; attrs?: Attrs | null } | null>): boolean {
    const $pos = doc.resolve(pos);
    const base = $pos.depth - depth;
    const innerType = (typesAfter && typesAfter[typesAfter.length - 1]) || { type: $pos.parent.type };

    if (base < 0 || (($pos.parent.type.spec as any).isolating as boolean) || !$pos.parent.canReplace($pos.index(), $pos.parent.childCount) || !innerType.type.validContent($pos.parent.content.cutByIndex($pos.index(), $pos.parent.childCount)))
        return false;

    for (let d = $pos.depth - 1, i = depth - 2; d > base; d--, i--) {
        const node = $pos.node(d);
        const index = $pos.index(d);

        if ((node.type.spec as any).isolating) return false;

        let rest = node.content.cutByIndex(index, node.childCount);
        const overrideChild = typesAfter && typesAfter[i + 1];

        if (overrideChild) rest = rest.replaceChild(0, overrideChild.type.create(overrideChild.attrs));

        const after = (typesAfter && typesAfter[i]) || { type: node.type };

        if (!node.canReplace(index + 1, node.childCount) || !after.type.validContent(rest)) return false;
    }

    const index = $pos.indexAfter(base);
    const baseType = typesAfter && typesAfter[0];

    return $pos.node(base).canReplaceWith(index, index, baseType ? baseType.type : $pos.node(base + 1).type);
}

function joinable(a: Node | null, b: Node | null): boolean {
    return !!(a && b && !a.isLeaf && a.canAppend(b));
}

/**
 * Whether the two nodes around `pos` can be joined.
 *
 * @group Function
 */
export function canJoin(doc: Node, pos: number): boolean {
    const $pos = doc.resolve(pos);
    const index = $pos.index();

    return joinable($pos.nodeBefore, $pos.nodeAfter) && $pos.parent.canReplace(index, index + 1);
}

/**
 * The closest position, looking in the given direction, where two nodes can be joined.
 *
 * @group Function
 */
export function joinPoint(doc: Node, pos: number, dir = -1): number | undefined {
    const $pos = doc.resolve(pos);

    for (let d = $pos.depth; ; d--) {
        let before: Node | null;
        let after: Node | null;
        let index = $pos.index(d);

        if (d === $pos.depth) {
            before = $pos.nodeBefore;
            after = $pos.nodeAfter;
        } else if (dir > 0) {
            before = $pos.node(d + 1);
            index++;
            after = $pos.node(d).maybeChild(index);
        } else {
            before = $pos.node(d).maybeChild(index - 1);
            after = $pos.node(d + 1);
        }

        if (before && !before.isTextblock && joinable(before, after) && $pos.node(d).canReplace(index, index + 1)) return pos;

        if (d === 0) break;

        pos = dir < 0 ? $pos.before(d) : $pos.after(d);
    }

    return undefined;
}

type WrapSpec = { type: NodeType; attrs?: Attrs | null };

function findWrappingOutside(range: NodeRange, type: NodeType): readonly NodeType[] | null {
    const { parent, startIndex, endIndex } = range;
    const around = parent.contentMatchAt(startIndex).findWrapping(type);

    if (!around) return null;

    const outer = around.length ? around[0] : type;

    return parent.canReplaceWith(startIndex, endIndex, outer) ? around : null;
}

function findWrappingInside(range: NodeRange, type: NodeType): readonly NodeType[] | null {
    const { parent, startIndex, endIndex } = range;
    const inner = parent.child(startIndex);
    const inside = type.contentMatch.findWrapping(inner.type);

    if (!inside) return null;

    const lastType = inside.length ? inside[inside.length - 1] : type;
    let innerMatch = lastType.contentMatch;

    for (let i = startIndex; innerMatch && i < endIndex; i++) innerMatch = innerMatch.matchType(parent.child(i).type) as typeof innerMatch;

    if (!innerMatch || !innerMatch.validEnd) return null;

    return inside;
}

/**
 * The chain of nodes that wraps a range in a node of the given type, with whatever intermediate
 * nodes the schema requires, or null when the range cannot be wrapped.
 *
 * @group Function
 */
export function findWrapping(range: NodeRange, nodeType: NodeType, attrs: Attrs | null = null, innerRange: NodeRange = range): WrapSpec[] | null {
    const around = findWrappingOutside(range, nodeType);
    const inner = around && findWrappingInside(innerRange, nodeType);

    if (!inner) return null;

    const outer: WrapSpec[] = around.map((type) => ({ type, attrs: null }));
    const inside: WrapSpec[] = inner.map((type) => ({ type, attrs: null }));

    return outer.concat({ type: nodeType, attrs }, inside);
}

/**
 * Whether the textblock at `pos` can become a node of the given type.
 */
function canChangeType(doc: Node, pos: number, type: NodeType): boolean {
    const $pos = doc.resolve(pos);
    const index = $pos.index();

    return $pos.parent.canReplaceWith(index, index + 1, type);
}

function adaptInline(parent: NodeType, fragment: Fragment): Fragment {
    const nodes: Node[] = [];

    fragment.forEach((child) => {
        if (child.isText) {
            nodes.push(child.mark(parent.allowedMarks(child.marks)));
        } else if (parent.contentMatch.matchType(child.type)) {
            nodes.push(child.mark(parent.allowedMarks(child.marks)));
        } else {
            const text = child.type.name === 'hardBreak' ? '\n' : child.textContent;

            if (text && parent.contentMatch.matchType(parent.schema.nodes['text'])) nodes.push(parent.schema.text(text, parent.allowedMarks(child.marks)));
        }
    });

    return Fragment.from(nodes);
}

/**
 * The editing operations. A transform holds a document and applies edits to it one after another,
 * recording where each edit moved positions. Documents are immutable, so every edit builds a new
 * tree that shares what it did not touch.
 *
 * @group Interface
 */
export class Transform {
    doc: Node;

    readonly before: Node;

    readonly mapping = new Mapping();

    /**
     * End of the content the last insertion produced, for the selection to land on.
     */
    insertEnd: number | null = null;

    constructor(doc: Node) {
        this.doc = this.before = doc;
    }

    get docChanged(): boolean {
        return this.mapping.maps.length > 0;
    }

    /**
     * Swaps the document for another one wholesale. Used to fold the outcome of a command that ran
     * against an intermediate state back into the transaction that has to be dispatched.
     */
    replaceDoc(doc: Node): this {
        this.mapping.maps.push(new StepMap([0, this.doc.content.size, doc.content.size]));
        this.doc = doc;
        this.docEdited();

        return this;
    }

    /**
     * Called after every edit, for subclasses that keep state an edit invalidates.
     */
    protected docEdited(): void {}

    private commit(doc: Node, map: StepMap): void {
        this.doc = doc;
        this.mapping.maps.push(map);
        this.docEdited();
    }

    /**
     * Replaces a range with a slice, exactly, and throws when the result would be invalid.
     */
    replaceExact(from: number, to: number, slice: Slice): this {
        const doc = this.doc.replace(from, to, slice);

        this.commit(doc, new StepMap(from === to && !slice.size ? [] : [from, to - from, slice.size]));
        this.insertEnd = from + slice.size;

        return this;
    }

    /**
     * Replaces a range with a slice. When the slice does not fit as it is, the range is cleared and
     * the content is fitted in - split across blocks, unwrapped, or flattened to text - instead of
     * failing.
     */
    replace(from: number, to: number = from, slice: Slice = Slice.empty): this {
        try {
            return this.replaceExact(from, to, slice);
        } catch (error) {
            if (!(error instanceof ReplaceError) && !(error instanceof RangeError)) throw error;
        }

        if (to > from && !slice.content.size) {
            const filler = this.fillerForDeletion(from, to);

            if (filler) return this.replaceExact(from, to, new Slice(filler, 0, 0));
        }

        try {
            return this.replaceRange(from, to, slice);
        } catch (error) {
            if (!(error instanceof ReplaceError) && !(error instanceof RangeError)) throw error;

            return this;
        }
    }

    replaceWith(from: number, to: number, content: Fragment | Node | readonly Node[]): this {
        return this.replace(from, to, new Slice(Fragment.from(content), 0, 0));
    }

    delete(from: number, to: number): this {
        return this.replace(from, to, Slice.empty);
    }

    insert(pos: number, content: Fragment | Node | readonly Node[]): this {
        return this.replaceWith(pos, pos, content);
    }

    /**
     * Replaces a range around an untouched gap: the content between `gapFrom` and `gapTo` is kept
     * and placed at `insert` inside the slice. The basis of every edit that wraps or unwraps.
     */
    replaceAround(from: number, to: number, gapFrom: number, gapTo: number, slice: Slice, insert: number): this {
        const gap = this.doc.slice(gapFrom, gapTo);

        if (gap.openStart || gap.openEnd) throw new ReplaceError('Structure gap-replace would overwrite content');

        const inserted = slice.insertAt(insert, gap.content);

        if (!inserted) throw new ReplaceError('Content does not fit in gap');

        const doc = this.doc.replace(from, to, inserted);

        this.commit(doc, new StepMap([from, gapFrom - from, insert, gapTo, to - gapTo, slice.size - insert]));
        this.insertEnd = from + slice.size;

        return this;
    }

    /**
     * The nodes that have to stand in for a deleted range of children so that their parent stays
     * valid - the empty paragraph a document or a list item needs - or null when the range is not a run
     * of children of one parent or no filling makes the parent valid.
     */
    private fillerForDeletion(from: number, to: number): Fragment | null {
        const $from = this.doc.resolve(from);
        const $to = this.doc.resolve(to);

        if (!$from.sameParent($to) || $from.parent.inlineContent) return null;

        const parent = $from.parent;
        const before = parent.content.cut(0, $from.parentOffset);
        const after = parent.content.cut($to.parentOffset);
        const match = parent.type.contentMatch.matchFragment(before);

        return match ? match.fillBefore(after, true) : null;
    }

    /**
     * Deletes a range exactly, filling in what the parent needs to stay valid, and throws when that is
     * not possible. Never widens the range.
     */
    private deleteExact(from: number, to: number): this {
        try {
            return this.replaceExact(from, to, Slice.empty);
        } catch (error) {
            if (!(error instanceof ReplaceError) && !(error instanceof RangeError)) throw error;

            const filler = to > from ? this.fillerForDeletion(from, to) : null;

            if (!filler) throw error;

            return this.replaceExact(from, to, new Slice(filler, 0, 0));
        }
    }

    /**
     * Deletes a range, taking whole nodes with it when the range covers them, so deleting the
     * contents of a list item deletes the item rather than leaving an invalid one behind.
     */
    deleteRange(from: number, to: number): this {
        try {
            return this.deleteRangeStrict(from, to);
        } catch (error) {
            if (!(error instanceof ReplaceError) && !(error instanceof RangeError)) throw error;

            return this.replace(from, to, Slice.empty);
        }
    }

    private deleteRangeStrict(from: number, to: number): this {
        const $from = this.doc.resolve(from);
        const $to = this.doc.resolve(to);
        const covered = this.coveredDepths($from, $to);

        for (let i = 0; i < covered.length; i++) {
            const depth = covered[i];
            const last = i === covered.length - 1;

            if ((last && depth === 0) || $from.node(depth).type.contentMatch.validEnd) return this.deleteExact($from.start(depth), $to.end(depth));

            if (depth > 0 && (last || $from.node(depth - 1).canReplace($from.index(depth - 1), $to.indexAfter(depth - 1)))) return this.deleteExact($from.before(depth), $to.after(depth));
        }

        for (let d = 1; d <= $from.depth && d <= $to.depth; d++) {
            if (from - $from.start(d) === $from.depth - d && to > $from.end(d)) return this.deleteExact($from.before(d), to);

            if (to - $to.start(d) === $to.depth - d && from < $to.end(d) && from <= $from.end(d)) {
                /* The start of the range sits inside a node that the end only touches: nothing to widen. */
                break;
            }
        }

        return this.deleteExact(from, to);
    }

    private coveredDepths($from: ResolvedPos, $to: ResolvedPos): number[] {
        const result: number[] = [];
        const minDepth = Math.min($from.depth, $to.depth);

        for (let d = minDepth; d >= 0; d--) {
            const start = $from.start(d);

            if (start < $from.pos - ($from.depth - d) || $to.end(d) > $to.pos + ($to.depth - d) || ($from.node(d).type.spec as any).isolating || ($to.node(d).type.spec as any).isolating) break;

            if (start === $to.start(d) || (d === $from.depth && d === $to.depth && $from.parent.inlineContent && $to.parent.inlineContent && d && $to.start(d - 1) === start - 1)) result.push(d);
        }

        return result;
    }

    /**
     * Clears a range that cannot be replaced in one go: the inline tails of the two end blocks and
     * every block between them, leaving both ends standing.
     */
    private clearAcross(from: number, to: number): void {
        const $from = this.doc.resolve(from);
        const $to = this.doc.resolve(to);
        const shared = $from.sharedDepth(to);

        if ($to.parent.inlineContent && $to.parentOffset > 0) this.replaceExact($to.start(), to, Slice.empty);

        const between = [$from.depth > shared ? $from.after(shared + 1) : from, $to.depth > shared ? $to.before(shared + 1) : to] as const;

        if (between[1] > between[0]) {
            try {
                this.replaceExact(between[0], between[1], Slice.empty);
            } catch {
                /* Content the container requires stays. */
            }
        }

        if ($from.parent.inlineContent && from < $from.end()) this.replaceExact(from, $from.end(), Slice.empty);
    }

    /**
     * The general replace: delete the range, then fit the slice in at its start.
     */
    replaceRange(from: number, to: number, slice: Slice): this {
        if (to > from) {
            try {
                this.deleteRangeStrict(from, to);
            } catch (error) {
                if (!(error instanceof ReplaceError) && !(error instanceof RangeError)) throw error;

                this.clearAcross(from, to);
            }

            from = this.mapping.map(from, -1);

            /* Deleting whole nodes can leave the position at a block edge - back inside a textblock. */
            this.insertEnd = from;
        }

        if (slice.size || slice.content.size) this.insertSlice(from, slice);
        else this.insertEnd = from;

        return this;
    }

    /**
     * Inserts one node over a range. Inline nodes go in place; a block goes between the blocks the
     * range sits in, splitting the textblock it falls in, or replacing it when it is empty.
     */
    replaceRangeWith(from: number, to: number, node: Node): this {
        if (to > from) {
            try {
                this.deleteRangeStrict(from, to);
            } catch (error) {
                if (!(error instanceof ReplaceError) && !(error instanceof RangeError)) throw error;

                this.clearAcross(from, to);
            }

            from = this.mapping.map(from, -1);
        }

        if (node.isInline) {
            this.replaceExact(from, from, new Slice(Fragment.from(node), 0, 0));

            return this;
        }

        this.insertBlock(from, node);

        return this;
    }

    private insertBlock(pos: number, node: Node): void {
        const $pos = this.doc.resolve(pos);
        const parent = $pos.parent;

        if (parent.isTextblock && $pos.depth > 0) {
            const grand = $pos.node($pos.depth - 1);
            const index = $pos.index($pos.depth - 1);

            if (parent.content.size === 0 && grand.canReplaceWith(index, index + 1, node.type)) {
                this.replaceExact($pos.before(), $pos.after(), new Slice(Fragment.from(node), 0, 0));

                return;
            }

            if ($pos.parentOffset === 0 || $pos.parentOffset === parent.content.size) {
                const at = $pos.parentOffset === 0 ? $pos.before() : $pos.after();
                const point = insertPoint(this.doc, at, node.type);

                if (point != null) {
                    this.replaceExact(point, point, new Slice(Fragment.from(node), 0, 0));

                    return;
                }
            } else if (canSplit(this.doc, pos)) {
                this.split(pos);

                const point = insertPoint(this.doc, pos + 1, node.type);

                if (point != null) {
                    this.replaceExact(point, point, new Slice(Fragment.from(node), 0, 0));

                    return;
                }
            }
        }

        const point = insertPoint(this.doc, pos, node.type);

        if (point != null) this.replaceExact(point, point, new Slice(Fragment.from(node), 0, 0));
    }

    /**
     * Fits a slice in at a collapsed position. Inline content lands in the textblock, open edges
     * merge into the blocks around the cursor, and whole blocks go between them.
     */
    private insertSlice(pos: number, slice: Slice): void {
        type Item = { inline: Fragment; open: boolean } | { block: Node };

        const items: Item[] = [];
        const walk = (fragment: Fragment, openStart: number, openEnd: number): void => {
            let run: Node[] = [];
            const flush = (open: boolean): void => {
                if (run.length) items.push({ inline: Fragment.from(run), open });

                run = [];
            };

            fragment.forEach((child, _offset, index) => {
                const openS = index === 0 ? openStart : 0;
                const openE = index === fragment.childCount - 1 ? openEnd : 0;

                if (child.isInline) {
                    run.push(child);

                    return;
                }

                flush(false);

                if (child.isTextblock) {
                    items.push({ inline: child.content, open: openS > 0 || openE > 0 });
                } else if ((openS > 0 || openE > 0) && !child.isLeaf) {
                    walk(child.content, Math.max(openS - 1, 0), Math.max(openE - 1, 0));
                } else {
                    items.push({ block: child });
                }
            });

            flush(false);
        };

        walk(slice.content, slice.openStart, slice.openEnd);

        if (!items.length) return;

        const $pos = this.doc.resolve(pos);
        const parent = $pos.parent;

        if (!parent.isTextblock) {
            /* A block position: only whole nodes can go here. */
            let at = pos;

            for (const item of items) {
                const node = 'block' in item ? item.block : $pos.parent.type.schema.nodes['paragraph']?.create(null, item.inline);

                if (!node) continue;

                const point = insertPoint(this.doc, at, node.type);

                if (point == null) continue;

                this.replaceExact(point, point, new Slice(Fragment.from(node), 0, 0));
                at = point + node.nodeSize;
            }

            this.insertEnd = at;

            return;
        }

        const first = items[0];
        const last = items[items.length - 1];

        /* Inline-only content, or a single run of text: no structure to add. */
        if (items.length === 1 && 'inline' in first) {
            this.replaceExact(pos, pos, new Slice(adaptInline(parent.type, first.inline), 0, 0));

            return;
        }

        let cursor = pos;
        let rest = items.slice();

        if ('inline' in first && first.open !== false) {
            this.replaceExact(cursor, cursor, new Slice(adaptInline(parent.type, first.inline), 0, 0));
            cursor = this.insertEnd!;
            rest = rest.slice(1);
        } else if ('inline' in first && first.inline.size) {
            /* A complete textblock at the start still becomes a block of its own below. */
        }

        let tail: Item | null = null;

        if (rest.length && 'inline' in last && last.open && rest[rest.length - 1] === last) {
            tail = last;
            rest = rest.slice(0, -1);
        }

        if (!rest.length && !tail) {
            this.insertEnd = cursor;

            return;
        }

        const $cursor = this.doc.resolve(cursor);
        const atEnd = $cursor.parentOffset === $cursor.parent.content.size;
        const atStart = $cursor.parentOffset === 0;
        let split = false;

        if (!atStart && !atEnd && canSplit(this.doc, cursor)) {
            this.split(cursor);
            split = true;
        }

        let at = split ? cursor + 1 : atStart && !atEnd ? $cursor.before() : atEnd ? $cursor.after() : cursor;
        const schema = parent.type.schema;
        const paragraph = schema.nodes['paragraph'];

        for (const item of rest) {
            const node = 'block' in item ? item.block : paragraph?.create(null, adaptInline(paragraph, item.inline));

            if (!node) continue;

            const point = insertPoint(this.doc, at, node.type);

            if (point == null) continue;

            this.replaceExact(point, point, new Slice(Fragment.from(node), 0, 0));
            at = point + node.nodeSize;
        }

        this.insertEnd = at;

        if (tail && 'inline' in tail) {
            /* The open end of the slice continues into the block the cursor was split from. */
            const $at = this.doc.resolve(at);

            if ($at.nodeAfter && $at.nodeAfter.isTextblock) {
                const inside = at + 1;

                this.replaceExact(inside, inside, new Slice(adaptInline($at.nodeAfter.type, tail.inline), 0, 0));
                this.insertEnd = inside + tail.inline.size;
            } else if (paragraph) {
                const node = paragraph.create(null, adaptInline(paragraph, tail.inline));
                const point = insertPoint(this.doc, at, paragraph);

                if (point != null) {
                    this.replaceExact(point, point, new Slice(Fragment.from(node), 0, 0));
                    this.insertEnd = point + node.nodeSize - 1;
                }
            }
        }
    }

    /**
     * Rewrites the inline content of every textblock a range touches, one node at a time.
     */
    private rewriteInline(from: number, to: number, change: (node: Node, parent: Node) => readonly Mark[]): void {
        const targets: Array<{ start: number; node: Node }> = [];

        this.doc.nodesBetween(from, to, (node, pos) => {
            if (node.inlineContent) targets.push({ start: pos + 1, node });
        });

        for (const { start, node } of targets) {
            const s = Math.max(from, start) - start;
            const e = Math.min(to, start + node.content.size) - start;

            if (e <= s) continue;

            const middle: Node[] = [];

            node.content.cut(s, e).forEach((child) => {
                if (child.isInline) middle.push(child.mark(change(child, node)));
                else middle.push(child);
            });

            const content = node.content.cut(0, s).append(Fragment.from(middle)).append(node.content.cut(e));

            if (content.eq(node.content)) continue;

            const doc = this.doc.replace(start, start + node.content.size, new Slice(content, 0, 0));

            this.commit(doc, StepMap.empty);
        }
    }

    addMark(from: number, to: number, mark: Mark): this {
        this.rewriteInline(from, to, (node, parent) => (!mark.isInSet(node.marks) && parent.type.allowsMarkType(mark.type) ? mark.addToSet(node.marks) : node.marks));

        return this;
    }

    removeMark(from: number, to: number, mark?: Mark | MarkType | null): this {
        this.rewriteInline(from, to, (node) => {
            let marks = node.marks;

            if (mark instanceof Mark) {
                marks = mark.removeFromSet(marks);
            } else if (mark) {
                marks = mark.removeFromSet(marks);
            } else {
                marks = Mark.none;
            }

            return marks;
        });

        return this;
    }

    /**
     * Changes the type, attributes or marks of the node at `pos` without touching its content.
     */
    setNodeMarkup(pos: number, type?: NodeType | null, attrs: Attrs | null = null, marks?: readonly Mark[]): this {
        const node = this.doc.nodeAt(pos);

        if (!node) throw new RangeError('No node at given position');

        const target = type || node.type;
        const newNode = target.create(attrs, null, marks || node.marks);

        if (node.isLeaf) return this.replaceExact(pos, pos + node.nodeSize, new Slice(Fragment.from(newNode), 0, 0));

        if (!target.validContent(node.content)) throw new RangeError(`Invalid content for node type ${target.name}`);

        return this.replaceAround(pos, pos + node.nodeSize, pos + 1, pos + node.nodeSize - 1, new Slice(Fragment.from(newNode), 0, 0), 1);
    }

    setNodeAttribute(pos: number, attr: string, value: unknown): this {
        const node = this.doc.nodeAt(pos);

        if (!node) throw new RangeError('No node at given position');

        return this.setNodeMarkup(pos, undefined, { ...node.attrs, [attr]: value });
    }

    /**
     * Changes every textblock in a range to the given type, clearing whatever the new type cannot
     * hold - marks, and inline nodes that become plain text.
     */
    setBlockType(from: number, to: number = from, type: NodeType, attrs: Attrs | null = null): this {
        if (!type.isTextblock) throw new RangeError('Type given to setBlockType should be a textblock');

        const targets: Array<{ pos: number; node: Node }> = [];

        this.doc.nodesBetween(from, to, (node, pos) => {
            if (node.isTextblock && !node.hasMarkup(type, attrs ?? undefined)) targets.push({ pos, node });

            return !node.isTextblock;
        });

        for (const target of targets) {
            const mapFrom = this.mapping.maps.length;
            const pos = this.mapping.slice(0, mapFrom).map(target.pos, 1);
            const node = this.doc.nodeAt(pos);

            if (!node || !node.isTextblock || !canChangeType(this.doc, pos, type)) continue;

            const adapted = adaptInline(type, node.content);

            if (!adapted.eq(node.content)) {
                const slice = new Slice(adapted, 0, 0);

                // Same size: only marks or node kinds changed, so no position moves.
                if (adapted.size === node.content.size) this.commit(this.doc.replace(pos + 1, pos + 1 + node.content.size, slice), StepMap.empty);
                else this.replaceExact(pos + 1, pos + 1 + node.content.size, slice);
            }

            const size = pos + 2 + adapted.size;

            this.replaceAround(pos, size, pos + 1, size - 1, new Slice(Fragment.from(type.create(attrs, null, node.marks)), 0, 0), 1);
        }

        return this;
    }

    split(pos: number, depth = 1, typesAfter?: ReadonlyArray<{ type: NodeType; attrs?: Attrs | null } | null>): this {
        const $pos = this.doc.resolve(pos);
        let before = Fragment.empty;
        let after = Fragment.empty;

        for (let d = $pos.depth, e = $pos.depth - depth, i = depth - 1; d > e; d--, i--) {
            before = Fragment.from($pos.node(d).copy(before));

            const typeAfter = typesAfter && typesAfter[i];

            after = Fragment.from(typeAfter ? typeAfter.type.create(typeAfter.attrs, after) : $pos.node(d).copy(after));
        }

        return this.replaceExact(pos, pos, new Slice(before.append(after), depth, depth));
    }

    join(pos: number, depth = 1): this {
        return this.replaceExact(pos - depth, pos + depth, Slice.empty);
    }

    lift(range: NodeRange, target: number): this {
        const { $from, $to, depth } = range;
        const gapStart = $from.before(depth + 1);
        const gapEnd = $to.after(depth + 1);
        let start = gapStart;
        let end = gapEnd;
        let before = Fragment.empty;
        let openStart = 0;

        for (let d = depth, splitting = false; d > target; d--) {
            if (splitting || $from.index(d) > 0) {
                splitting = true;
                before = Fragment.from($from.node(d).copy(before));
                openStart++;
            } else {
                start--;
            }
        }

        let after = Fragment.empty;
        let openEnd = 0;

        for (let d = depth, splitting = false; d > target; d--) {
            if (splitting || $to.after(d + 1) < $to.end(d)) {
                splitting = true;
                after = Fragment.from($to.node(d).copy(after));
                openEnd++;
            } else {
                end++;
            }
        }

        return this.replaceAround(start, end, gapStart, gapEnd, new Slice(before.append(after), openStart, openEnd), before.size - openStart);
    }

    wrap(range: NodeRange, wrappers: readonly WrapSpec[]): this {
        let content = Fragment.empty;

        for (let i = wrappers.length - 1; i >= 0; i--) {
            if (content.size) {
                const match = wrappers[i].type.contentMatch.matchFragment(content);

                if (!match || !match.validEnd) throw new RangeError('Wrapper type given to wrap does not form valid content of its parent wrapper');
            }

            content = Fragment.from(wrappers[i].type.create(wrappers[i].attrs, content));
        }

        const start = range.start;
        const end = range.end;

        return this.replaceAround(start, end, start, end, new Slice(content, 0, 0), wrappers.length);
    }
}
