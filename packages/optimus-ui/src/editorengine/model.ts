import type { ContentMatch } from './content';
import type { MarkType, NodeType, Schema } from './schema';

/**
 * Attribute bag of a node or a mark. Always a plain, frozen-by-convention object.
 *
 * @group Interface
 */
export type Attrs = Readonly<Record<string, any>>;

export class ReplaceError extends Error {}

function compareDeep(a: any, b: any): boolean {
    if (a === b) return true;

    if (!(a && typeof a === 'object') || !(b && typeof b === 'object')) return false;

    const array = Array.isArray(a);

    if (Array.isArray(b) !== array) return false;

    if (array) {
        if (a.length !== b.length) return false;

        for (let i = 0; i < a.length; i++) if (!compareDeep(a[i], b[i])) return false;

        return true;
    }

    for (const key in a) if (!(key in b) || !compareDeep(a[key], b[key])) return false;

    for (const key in b) if (!(key in a)) return false;

    return true;
}

/**
 * A mark: inline formatting attached to text, such as bold or a link.
 *
 * @group Interface
 */
export class Mark {
    static none: readonly Mark[] = [];

    constructor(
        readonly type: MarkType,
        readonly attrs: Attrs
    ) {}

    /**
     * Adds this mark to a set, respecting the exclusion rules and keeping the set sorted by rank.
     */
    addToSet(set: readonly Mark[]): readonly Mark[] {
        let copy: Mark[] | undefined;
        let placed = false;

        for (let i = 0; i < set.length; i++) {
            const other = set[i];

            if (this.eq(other)) return set;

            if (this.type.excludes(other.type)) {
                if (!copy) copy = set.slice(0, i);
            } else if (other.type.excludes(this.type)) {
                return set;
            } else {
                if (!placed && other.type.rank > this.type.rank) {
                    if (!copy) copy = set.slice(0, i);

                    copy.push(this);
                    placed = true;
                }

                if (copy) copy.push(other);
            }
        }

        if (!copy) copy = set.slice();

        if (!placed) copy.push(this);

        return copy;
    }

    removeFromSet(set: readonly Mark[]): readonly Mark[] {
        for (let i = 0; i < set.length; i++) if (this.eq(set[i])) return set.slice(0, i).concat(set.slice(i + 1));

        return set;
    }

    isInSet(set: readonly Mark[]): boolean {
        for (let i = 0; i < set.length; i++) if (this.eq(set[i])) return true;

        return false;
    }

    eq(other: Mark): boolean {
        return this === other || (this.type === other.type && compareDeep(this.attrs, other.attrs));
    }

    static sameSet(a: readonly Mark[], b: readonly Mark[]): boolean {
        if (a === b) return true;

        if (a.length !== b.length) return false;

        for (let i = 0; i < a.length; i++) if (!a[i].eq(b[i])) return false;

        return true;
    }

    static setFrom(marks?: Mark | readonly Mark[] | null): readonly Mark[] {
        if (!marks || (Array.isArray(marks) && marks.length === 0)) return Mark.none;

        if (marks instanceof Mark) return [marks];

        const copy = (marks as readonly Mark[]).slice();

        copy.sort((a, b) => a.type.rank - b.type.rank);

        return copy;
    }

    toJSON(): Record<string, unknown> {
        const result: Record<string, unknown> = { type: this.type.name };

        for (const _ in this.attrs) {
            result['attrs'] = this.attrs;
            break;
        }

        return result;
    }
}

/**
 * An immutable list of nodes with the total size cached, the content of a node.
 *
 * @group Interface
 */
export class Fragment {
    static empty = new Fragment([], 0);

    constructor(
        readonly content: readonly Node[],
        size?: number
    ) {
        this.size = size ?? content.reduce((total, node) => total + node.nodeSize, 0);
    }

    readonly size: number;

    get childCount(): number {
        return this.content.length;
    }

    get firstChild(): Node | null {
        return this.content.length ? this.content[0] : null;
    }

    get lastChild(): Node | null {
        return this.content.length ? this.content[this.content.length - 1] : null;
    }

    child(index: number): Node {
        const found = this.content[index];

        if (!found) throw new RangeError(`Index ${index} out of range for ${this}`);

        return found;
    }

    maybeChild(index: number): Node | null {
        return this.content[index] || null;
    }

    forEach(f: (node: Node, offset: number, index: number) => void): void {
        for (let i = 0, pos = 0; i < this.content.length; i++) {
            const child = this.content[i];

            f(child, pos, i);
            pos += child.nodeSize;
        }
    }

    nodesBetween(from: number, to: number, f: (node: Node, pos: number, parent: Node | null, index: number) => boolean | void, nodeStart = 0, parent?: Node): void {
        for (let i = 0, pos = 0; pos < to; i++) {
            const child = this.content[i];
            const end = pos + child.nodeSize;

            if (end > from && f(child, nodeStart + pos, parent || null, i) !== false && child.content.size) {
                const start = pos + 1;

                child.content.nodesBetween(Math.max(0, from - start), Math.min(child.content.size, to - start), f, nodeStart + start, child);
            }

            pos = end;
        }
    }

    descendants(f: (node: Node, pos: number, parent: Node | null, index: number) => boolean | void): void {
        this.nodesBetween(0, this.size, f);
    }

    textBetween(from: number, to: number, blockSeparator?: string, leafText?: string | ((node: Node) => string)): string {
        let text = '';
        let first = true;

        this.nodesBetween(
            from,
            to,
            (node, pos) => {
                const nodeText = node.isText ? node.text!.slice(Math.max(from, pos) - pos, to - pos) : !node.isLeaf ? '' : leafText ? (typeof leafText === 'function' ? leafText(node) : leafText) : ((node.type.spec as any).leafText?.(node) ?? '');

                if (node.isBlock && ((node.isLeaf && nodeText) || node.isTextblock) && blockSeparator) {
                    if (first) first = false;
                    else text += blockSeparator;
                }

                text += nodeText;
            },
            0
        );

        return text;
    }

    append(other: Fragment): Fragment {
        if (!other.size) return this;

        if (!this.size) return other;

        const last = this.lastChild!;
        const first = other.firstChild!;
        const content = this.content.slice();
        let i = 0;

        if (last.isText && last.sameMarkup(first)) {
            content[content.length - 1] = (last as TextNode).withText((last as TextNode).text + (first as TextNode).text);
            i = 1;
        }

        for (; i < other.content.length; i++) content.push(other.content[i]);

        return new Fragment(content, this.size + other.size);
    }

    cut(from: number, to: number = this.size): Fragment {
        if (from === 0 && to === this.size) return this;

        const result: Node[] = [];
        let size = 0;

        if (to > from) {
            for (let i = 0, pos = 0; pos < to; i++) {
                let child = this.content[i];
                const end = pos + child.nodeSize;

                if (end > from) {
                    if (pos < from || end > to) {
                        if (child.isText) child = child.cut(Math.max(0, from - pos), Math.min((child as TextNode).text.length, to - pos));
                        else child = child.cut(Math.max(0, from - pos - 1), Math.min(child.content.size, to - pos - 1));
                    }

                    result.push(child);
                    size += child.nodeSize;
                }

                pos = end;
            }
        }

        return new Fragment(result, size);
    }

    cutByIndex(from: number, to: number): Fragment {
        if (from === to) return Fragment.empty;

        if (from === 0 && to === this.content.length) return this;

        return new Fragment(this.content.slice(from, to));
    }

    replaceChild(index: number, node: Node): Fragment {
        const current = this.content[index];

        if (current === node) return this;

        const copy = this.content.slice();

        copy[index] = node;

        return new Fragment(copy, this.size + node.nodeSize - current.nodeSize);
    }

    addToStart(node: Node): Fragment {
        return new Fragment([node].concat(this.content as Node[]), this.size + node.nodeSize);
    }

    addToEnd(node: Node): Fragment {
        return new Fragment((this.content as Node[]).concat(node), this.size + node.nodeSize);
    }

    eq(other: Fragment): boolean {
        if (this.content.length !== other.content.length) return false;

        for (let i = 0; i < this.content.length; i++) if (!this.content[i].eq(other.content[i])) return false;

        return true;
    }

    /**
     * Finds the child at (or just before) a position, with its offset. `round` decides which side
     * wins when the position falls inside a child: negative rounds down, positive rounds up.
     */
    findIndex(pos: number, round = -1): { index: number; offset: number } {
        if (pos === 0) return { index: 0, offset: pos };

        if (pos === this.size) return { index: this.content.length, offset: pos };

        if (pos > this.size || pos < 0) throw new RangeError(`Position ${pos} outside of fragment (${this})`);

        for (let i = 0, curPos = 0; ; i++) {
            const cur = this.child(i);
            const end = curPos + cur.nodeSize;

            if (end >= pos) {
                if (end === pos || round > 0) return { index: i + 1, offset: end };

                return { index: i, offset: curPos };
            }

            curPos = end;
        }
    }

    toString(): string {
        return `<${this.content.join(', ')}>`;
    }

    toJSON(): unknown[] | null {
        return this.content.length ? this.content.map((node) => node.toJSON()) : null;
    }

    /**
     * Builds a fragment from a node, a list of nodes, another fragment or nothing.
     */
    static from(nodes?: Fragment | Node | readonly Node[] | null): Fragment {
        if (!nodes) return Fragment.empty;

        if (nodes instanceof Fragment) return nodes;

        if (Array.isArray(nodes)) return Fragment.fromArray(nodes);

        if ((nodes as Node).attrs) return new Fragment([nodes as Node], (nodes as Node).nodeSize);

        throw new RangeError(`Can not convert ${nodes} to a Fragment`);
    }

    static fromArray(array: readonly Node[]): Fragment {
        if (!array.length) return Fragment.empty;

        let joined: Node[] | undefined;
        let size = 0;

        for (let i = 0; i < array.length; i++) {
            const node = array[i];

            size += node.nodeSize;

            if (i && node.isText && array[i - 1].sameMarkup(node)) {
                if (!joined) joined = array.slice(0, i);

                joined[joined.length - 1] = (node as TextNode).withText((joined[joined.length - 1] as TextNode).text + (node as TextNode).text);
            } else if (joined) {
                joined.push(node);
            }
        }

        return new Fragment(joined || array, size);
    }
}

/**
 * A node of the document tree: a block, an inline leaf or a text run. Nodes are immutable, and
 * every edit builds a new tree that shares every untouched subtree with the old one - which is what
 * lets the history keep whole documents and the renderer skip unchanged blocks by identity.
 *
 * @group Interface
 */
export class Node {
    constructor(
        readonly type: NodeType,
        readonly attrs: Attrs,
        content?: Fragment | null,
        readonly marks: readonly Mark[] = Mark.none
    ) {
        this.content = content || Fragment.empty;
    }

    readonly content: Fragment;

    readonly text?: string;

    get nodeSize(): number {
        return this.isLeaf ? 1 : 2 + this.content.size;
    }

    get childCount(): number {
        return this.content.childCount;
    }

    child(index: number): Node {
        return this.content.child(index);
    }

    maybeChild(index: number): Node | null {
        return this.content.maybeChild(index);
    }

    forEach(f: (node: Node, offset: number, index: number) => void): void {
        this.content.forEach(f);
    }

    nodesBetween(from: number, to: number, f: (node: Node, pos: number, parent: Node | null, index: number) => boolean | void, startPos = 0): void {
        this.content.nodesBetween(from, to, f, startPos, this);
    }

    descendants(f: (node: Node, pos: number, parent: Node | null, index: number) => boolean | void): void {
        this.nodesBetween(0, this.content.size, f);
    }

    get textContent(): string {
        return this.isLeaf && (this.type.spec as any).leafText ? (this.type.spec as any).leafText(this) : this.textBetween(0, this.content.size, '');
    }

    textBetween(from: number, to: number, blockSeparator?: string, leafText?: string | ((node: Node) => string)): string {
        return this.content.textBetween(from, to, blockSeparator, leafText);
    }

    get firstChild(): Node | null {
        return this.content.firstChild;
    }

    get lastChild(): Node | null {
        return this.content.lastChild;
    }

    eq(other: Node): boolean {
        return this === other || (this.sameMarkup(other) && this.content.eq(other.content));
    }

    sameMarkup(other: Node): boolean {
        return this.hasMarkup(other.type, other.attrs, other.marks);
    }

    hasMarkup(type: NodeType, attrs?: Attrs | null, marks?: readonly Mark[]): boolean {
        return this.type === type && compareDeep(this.attrs, attrs || type.defaultAttrs) && Mark.sameSet(this.marks, marks || Mark.none);
    }

    copy(content: Fragment | null = null): Node {
        if (content === this.content) return this;

        return new Node(this.type, this.attrs, content, this.marks);
    }

    mark(marks: readonly Mark[]): Node {
        return marks === this.marks ? this : new Node(this.type, this.attrs, this.content, marks);
    }

    cut(from: number, to: number = this.content.size): Node {
        if (from === 0 && to === this.content.size) return this;

        return this.copy(this.content.cut(from, to));
    }

    slice(from: number, to: number = this.content.size, includeParents = false): Slice {
        if (from === to) return Slice.empty;

        const $from = this.resolve(from);
        const $to = this.resolve(to);
        const depth = includeParents ? 0 : $from.sharedDepth(to);
        const start = $from.start(depth);
        const node = $from.node(depth);
        const content = node.content.cut($from.pos - start, $to.pos - start);

        return new Slice(content, $from.depth - depth, $to.depth - depth);
    }

    replace(from: number, to: number, slice: Slice): Node {
        return replace(this.resolve(from), this.resolve(to), slice);
    }

    nodeAt(pos: number): Node | null {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        for (let node: Node | null = this; ;) {
            const { index, offset } = node.content.findIndex(pos);

            node = node.maybeChild(index);

            if (!node) return null;

            if (offset === pos || node.isText) return node;

            pos -= offset + 1;
        }
    }

    childAfter(pos: number): { node: Node | null; index: number; offset: number } {
        const { index, offset } = this.content.findIndex(pos);

        return { node: this.content.maybeChild(index), index, offset };
    }

    childBefore(pos: number): { node: Node | null; index: number; offset: number } {
        if (pos === 0) return { node: null, index: 0, offset: 0 };

        const { index, offset } = this.content.findIndex(pos);

        if (offset < pos) return { node: this.content.child(index), index, offset };

        const node = this.content.child(index - 1);

        return { node, index: index - 1, offset: offset - node.nodeSize };
    }

    resolve(pos: number): ResolvedPos {
        return ResolvedPos.resolve(this, pos);
    }

    rangeHasMark(from: number, to: number, type: MarkType): boolean {
        let found = false;

        if (to > from) {
            this.nodesBetween(from, to, (node) => {
                if (type.isInSet(node.marks)) found = true;

                return !found;
            });
        }

        return found;
    }

    get isBlock(): boolean {
        return this.type.isBlock;
    }

    get isTextblock(): boolean {
        return this.type.isTextblock;
    }

    get inlineContent(): boolean {
        return this.type.inlineContent;
    }

    get isInline(): boolean {
        return this.type.isInline;
    }

    get isText(): boolean {
        return this.type.isText;
    }

    get isLeaf(): boolean {
        return this.type.isLeaf;
    }

    get isAtom(): boolean {
        return this.type.isAtom;
    }

    toString(): string {
        if ((this.type.spec as any).toDebugString) return (this.type.spec as any).toDebugString(this);

        let name = this.type.name;

        if (this.content.size) name += `(${this.content.toString()})`;

        return wrapMarks(this.marks, name);
    }

    contentMatchAt(index: number): ContentMatch {
        const match = this.type.contentMatch.matchFragment(this.content, 0, index);

        if (!match) throw new Error('Called contentMatchAt on a node with invalid content');

        return match;
    }

    canReplace(from: number, to: number, replacement: Fragment = Fragment.empty, start = 0, end: number = replacement.childCount): boolean {
        const one = this.contentMatchAt(from).matchFragment(replacement, start, end);
        const two = one && one.matchFragment(this.content, to);

        if (!two || !two.validEnd) return false;

        for (let i = start; i < end; i++) if (!this.type.allowsMarks(replacement.child(i).marks)) return false;

        return true;
    }

    canReplaceWith(from: number, to: number, type: NodeType, marks?: readonly Mark[]): boolean {
        if (marks && !this.type.allowsMarks(marks)) return false;

        const start = this.contentMatchAt(from).matchType(type);
        const end = start && start.matchFragment(this.content, to);

        return end ? end.validEnd : false;
    }

    canAppend(other: Node): boolean {
        if (other.content.size) return this.canReplace(this.childCount, this.childCount, other.content);

        return this.type.compatibleContent(other.type);
    }

    /**
     * Throws when the content does not satisfy the node's content expression.
     */
    check(): void {
        this.type.checkContent(this.content);
        this.content.forEach((node) => node.check());
    }

    toJSON(): Record<string, unknown> {
        const result: Record<string, unknown> = { type: this.type.name };

        for (const _ in this.attrs) {
            result['attrs'] = this.attrs;
            break;
        }

        if (this.content.size) result['content'] = this.content.toJSON();

        if (this.marks.length) result['marks'] = this.marks.map((mark) => mark.toJSON());

        return result;
    }
}

/**
 * A run of text carrying one set of marks.
 *
 * @group Interface
 */
export class TextNode extends Node {
    declare readonly text: string;

    constructor(type: NodeType, attrs: Attrs, text: string, marks?: readonly Mark[]) {
        super(type, attrs, null, marks);

        if (!text) throw new RangeError('Empty text nodes are not allowed');

        (this as { text: string }).text = text;
    }

    override get nodeSize(): number {
        return this.text.length;
    }

    override get textContent(): string {
        return this.text;
    }

    override toString(): string {
        return wrapMarks(this.marks, JSON.stringify(this.text));
    }

    override textBetween(from: number, to: number): string {
        return this.text.slice(from, to);
    }

    override mark(marks: readonly Mark[]): Node {
        return marks === this.marks ? this : new TextNode(this.type, this.attrs, this.text, marks);
    }

    withText(text: string): TextNode {
        if (text === this.text) return this;

        return new TextNode(this.type, this.attrs, text, this.marks);
    }

    override cut(from = 0, to: number = this.text.length): TextNode {
        if (from === 0 && to === this.text.length) return this;

        return this.withText(this.text.slice(from, to));
    }

    override eq(other: Node): boolean {
        return this.sameMarkup(other) && this.text === (other as TextNode).text;
    }

    override toJSON(): Record<string, unknown> {
        return { ...super.toJSON(), text: this.text };
    }
}

function wrapMarks(marks: readonly Mark[], str: string): string {
    for (let i = marks.length - 1; i >= 0; i--) str = `${marks[i].type.name}(${str})`;

    return str;
}

/**
 * A position in the document resolved against its ancestors: depth, parent, index within each
 * ancestor and the text offset. Most structural questions are asked of one of these.
 *
 * @group Interface
 */
export class ResolvedPos {
    constructor(
        readonly pos: number,
        readonly path: any[],
        readonly parentOffset: number
    ) {
        this.depth = path.length / 3 - 1;
    }

    readonly depth: number;

    private resolveDepth(val: number | undefined | null): number {
        if (val == null) return this.depth;

        if (val < 0) return this.depth + val;

        return val;
    }

    get parent(): Node {
        return this.node(this.depth);
    }

    get doc(): Node {
        return this.node(0);
    }

    node(depth?: number | null): Node {
        return this.path[this.resolveDepth(depth) * 3];
    }

    index(depth?: number | null): number {
        return this.path[this.resolveDepth(depth) * 3 + 1];
    }

    indexAfter(depth?: number | null): number {
        depth = this.resolveDepth(depth);

        return this.index(depth) + (depth === this.depth && !this.textOffset ? 0 : 1);
    }

    start(depth?: number | null): number {
        depth = this.resolveDepth(depth);

        return depth === 0 ? 0 : this.path[depth * 3 - 1] + 1;
    }

    end(depth?: number | null): number {
        depth = this.resolveDepth(depth);

        return this.start(depth) + this.node(depth).content.size;
    }

    before(depth?: number | null): number {
        depth = this.resolveDepth(depth);

        if (!depth) throw new RangeError('There is no position before the top-level node');

        return depth === this.depth + 1 ? this.pos : this.path[depth * 3 - 1];
    }

    after(depth?: number | null): number {
        depth = this.resolveDepth(depth);

        if (!depth) throw new RangeError('There is no position after the top-level node');

        return depth === this.depth + 1 ? this.pos : this.path[depth * 3 - 1] + this.path[depth * 3].nodeSize;
    }

    get textOffset(): number {
        return this.pos - this.path[this.path.length - 1];
    }

    get nodeAfter(): Node | null {
        const parent = this.parent;
        const index = this.index(this.depth);

        if (index === parent.childCount) return null;

        const dOff = this.pos - this.path[this.path.length - 1];
        const child = parent.child(index);

        return dOff ? parent.child(index).cut(dOff) : child;
    }

    get nodeBefore(): Node | null {
        const index = this.index(this.depth);
        const dOff = this.pos - this.path[this.path.length - 1];

        if (dOff) return this.parent.child(index).cut(0, dOff);

        return index === 0 ? null : this.parent.child(index - 1);
    }

    posAtIndex(index: number, depth?: number | null): number {
        depth = this.resolveDepth(depth);

        const node = this.path[depth * 3];
        let pos = depth === 0 ? 0 : this.path[depth * 3 - 1] + 1;

        for (let i = 0; i < index; i++) pos += node.child(i).nodeSize;

        return pos;
    }

    /**
     * The marks the next typed character would get: those of the text around the position, minus
     * the ones that are not inclusive at their edge.
     */
    marks(): readonly Mark[] {
        const parent = this.parent;
        const index = this.index();

        if (parent.content.size === 0) return Mark.none;

        if (this.textOffset) return parent.child(index).marks;

        let main = parent.maybeChild(index - 1);
        let other = parent.maybeChild(index);

        if (!main) {
            const tmp = main;

            main = other;
            other = tmp;
        }

        let marks = main!.marks;

        for (let i = 0; i < marks.length; i++) {
            if ((marks[i].type.spec as any).inclusive === false && (!other || !marks[i].isInSet(other.marks))) marks = marks[i--].removeFromSet(marks);
        }

        return marks;
    }

    /**
     * The marks to carry when this position is the start of a range that ends at `$end`.
     */
    marksAcross($end: ResolvedPos): readonly Mark[] | null {
        const after = this.parent.maybeChild(this.index());

        if (!after || !after.isInline) return null;

        let marks = after.marks;
        const next = $end.parent.maybeChild($end.index());

        for (let i = 0; i < marks.length; i++) {
            if ((marks[i].type.spec as any).inclusive === false && (!next || !marks[i].isInSet(next.marks))) marks = marks[i--].removeFromSet(marks);
        }

        return marks;
    }

    sharedDepth(pos: number): number {
        for (let depth = this.depth; depth > 0; depth--) if (this.start(depth) <= pos && this.end(depth) >= pos) return depth;

        return 0;
    }

    blockRange(other: ResolvedPos = this, pred?: (node: Node) => boolean): NodeRange | null {
        if (other.pos < this.pos) return other.blockRange(this, pred);

        for (let d = this.depth - (this.parent.inlineContent || this.pos === other.pos ? 1 : 0); d >= 0; d--) {
            if (other.pos <= this.end(d) && (!pred || pred(this.node(d)))) return new NodeRange(this, other, d);
        }

        return null;
    }

    sameParent(other: ResolvedPos): boolean {
        return this.pos - this.parentOffset === other.pos - other.parentOffset;
    }

    max(other: ResolvedPos): ResolvedPos {
        return other.pos > this.pos ? other : this;
    }

    min(other: ResolvedPos): ResolvedPos {
        return other.pos < this.pos ? other : this;
    }

    toString(): string {
        let str = '';

        for (let i = 1; i <= this.depth; i++) str += (str ? '/' : '') + this.node(i).type.name + '_' + this.index(i - 1);

        return str + ':' + this.parentOffset;
    }

    static resolve(doc: Node, pos: number): ResolvedPos {
        if (!(pos >= 0 && pos <= doc.content.size)) throw new RangeError(`Position ${pos} out of range`);

        const path: any[] = [];
        let start = 0;
        let parentOffset = pos;

        for (let node = doc; ;) {
            const { index, offset } = node.content.findIndex(parentOffset);
            const rem = parentOffset - offset;

            path.push(node, index, start + offset);

            if (!rem) break;

            node = node.child(index);

            if (node.isText) break;

            parentOffset = rem - 1;
            start += offset + 1;
        }

        return new ResolvedPos(pos, path, parentOffset);
    }
}

/**
 * A range of sibling nodes inside one parent, found from a pair of positions.
 *
 * @group Interface
 */
export class NodeRange {
    constructor(
        readonly $from: ResolvedPos,
        readonly $to: ResolvedPos,
        readonly depth: number
    ) {}

    get start(): number {
        return this.$from.before(this.depth + 1);
    }

    get end(): number {
        return this.$to.after(this.depth + 1);
    }

    get parent(): Node {
        return this.$from.node(this.depth);
    }

    get startIndex(): number {
        return this.$from.index(this.depth);
    }

    get endIndex(): number {
        return this.$to.indexAfter(this.depth);
    }
}

/**
 * A piece of document with open sides: a fragment plus how many levels of the first and last node
 * are "cut through" rather than complete. What copy, paste and every replace work with.
 *
 * @group Interface
 */
export class Slice {
    static empty = new Slice(Fragment.empty, 0, 0);

    constructor(
        readonly content: Fragment,
        readonly openStart: number,
        readonly openEnd: number
    ) {}

    get size(): number {
        return this.content.size - this.openStart - this.openEnd;
    }

    eq(other: Slice): boolean {
        return this.content.eq(other.content) && this.openStart === other.openStart && this.openEnd === other.openEnd;
    }

    toString(): string {
        return `${this.content}(${this.openStart},${this.openEnd})`;
    }

    /**
     * Inserts a fragment at a position inside the slice, or returns null when the parent there does
     * not accept it.
     */
    insertAt(pos: number, fragment: Fragment): Slice | null {
        const content = insertInto(this.content, pos + this.openStart, fragment);

        return content && new Slice(content, this.openStart, this.openEnd);
    }

    /**
     * Builds a slice from a fragment, opening it as deep as the nodes allow.
     */
    static maxOpen(fragment: Fragment, openIsolating = true): Slice {
        let openStart = 0;
        let openEnd = 0;

        for (let n = fragment.firstChild; n && !n.isLeaf && (openIsolating || !(n.type.spec as any).isolating); n = n.firstChild) openStart++;

        for (let n = fragment.lastChild; n && !n.isLeaf && (openIsolating || !(n.type.spec as any).isolating); n = n.lastChild) openEnd++;

        return new Slice(fragment, openStart, openEnd);
    }
}

/* ---- replace ---------------------------------------------------------------------------- */

export function replace($from: ResolvedPos, $to: ResolvedPos, slice: Slice): Node {
    if (slice.openStart > $from.depth) throw new ReplaceError('Inserted content deeper than insertion position');

    if ($from.depth - slice.openStart !== $to.depth - slice.openEnd) throw new ReplaceError('Inconsistent open depths');

    return replaceOuter($from, $to, slice, 0);
}

function replaceOuter($from: ResolvedPos, $to: ResolvedPos, slice: Slice, depth: number): Node {
    const index = $from.index(depth);
    const node = $from.node(depth);

    if (index === $to.index(depth) && depth < $from.depth - slice.openStart) {
        const inner = replaceOuter($from, $to, slice, depth + 1);

        return node.copy(node.content.replaceChild(index, inner));
    }

    if (!slice.content.size) return close(node, replaceTwoWay($from, $to, depth));

    if (!slice.openStart && !slice.openEnd && $from.depth === depth && $to.depth === depth) {
        const parent = $from.parent;
        const content = parent.content;

        return close(parent, content.cut(0, $from.parentOffset).append(slice.content).append(content.cut($to.parentOffset)));
    }

    const { start, end } = prepareSliceForReplace(slice, $from);

    return close(node, replaceThreeWay($from, start, end, $to, depth));
}

function checkJoin(main: Node, sub: Node): void {
    if (!sub.type.compatibleContent(main.type)) throw new ReplaceError(`Cannot join ${sub.type.name} onto ${main.type.name}`);
}

function joinable($before: ResolvedPos, $after: ResolvedPos, depth: number): Node {
    const node = $before.node(depth);

    checkJoin(node, $after.node(depth));

    return node;
}

function addNode(child: Node, target: Node[]): void {
    const last = target.length - 1;

    if (last >= 0 && child.isText && child.sameMarkup(target[last])) target[last] = (child as TextNode).withText((target[last] as TextNode).text + (child as TextNode).text);
    else target.push(child);
}

function addRange($start: ResolvedPos | null, $end: ResolvedPos | null, depth: number, target: Node[]): void {
    const node = ($end || $start)!.node(depth);
    let startIndex = 0;
    const endIndex = $end ? $end.index(depth) : node.childCount;

    if ($start) {
        startIndex = $start.index(depth);

        if ($start.depth > depth) {
            startIndex++;
        } else if ($start.textOffset) {
            addNode($start.nodeAfter!, target);
            startIndex++;
        }
    }

    for (let i = startIndex; i < endIndex; i++) addNode(node.child(i), target);

    if ($end && $end.depth === depth && $end.textOffset) addNode($end.nodeBefore!, target);
}

function close(node: Node, content: Fragment): Node {
    node.type.checkContent(content);

    return node.copy(content);
}

function replaceThreeWay($from: ResolvedPos, $start: ResolvedPos, $end: ResolvedPos, $to: ResolvedPos, depth: number): Fragment {
    const openStart = $from.depth > depth && joinable($from, $start, depth + 1);
    const openEnd = $to.depth > depth && joinable($end, $to, depth + 1);
    const content: Node[] = [];

    addRange(null, $from, depth, content);

    if (openStart && openEnd && $start.index(depth) === $end.index(depth)) {
        checkJoin(openStart, openEnd);
        addNode(close(openStart, replaceThreeWay($from, $start, $end, $to, depth + 1)), content);
    } else {
        if (openStart) addNode(close(openStart, replaceTwoWay($from, $start, depth + 1)), content);

        addRange($start, $end, depth, content);

        if (openEnd) addNode(close(openEnd, replaceTwoWay($end, $to, depth + 1)), content);
    }

    addRange($to, null, depth, content);

    return new Fragment(content);
}

function replaceTwoWay($from: ResolvedPos, $to: ResolvedPos, depth: number): Fragment {
    const content: Node[] = [];

    addRange(null, $from, depth, content);

    if ($from.depth > depth) {
        const type = joinable($from, $to, depth + 1);

        addNode(close(type, replaceTwoWay($from, $to, depth + 1)), content);
    }

    addRange($to, null, depth, content);

    return new Fragment(content);
}

function prepareSliceForReplace(slice: Slice, $along: ResolvedPos): { start: ResolvedPos; end: ResolvedPos } {
    const extra = $along.depth - slice.openStart;
    const parent = $along.node(extra);
    let node = parent.copy(slice.content);

    for (let i = extra - 1; i >= 0; i--) node = $along.node(i).copy(Fragment.from(node));

    return {
        start: node.resolve(slice.openStart + extra),
        end: node.resolve(node.content.size - slice.openEnd - extra)
    };
}

function insertInto(content: Fragment, dist: number, insert: Fragment, parent?: Node): Fragment | null {
    const { index, offset } = content.findIndex(dist);
    const child = content.maybeChild(index);

    if (offset === dist || child!.isText) {
        if (parent && !parent.canReplace(index, index, insert)) return null;

        return content.cut(0, dist).append(insert).append(content.cut(dist));
    }

    const inner = insertInto(child!.content, dist - offset - 1, insert, child!);

    return inner && content.replaceChild(index, child!.copy(inner));
}
