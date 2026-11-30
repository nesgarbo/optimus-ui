import { Fragment, Mark, Slice } from './model';
import type { Node, ResolvedPos } from './model';
import { Mapping, Transform } from './transform';
import type { DOMParser } from './dom';
import type { DecorationSet } from './decorations';
import type { EditorView, NodeViewConstructor } from './view';
import type { MarkType, Schema } from './schema';

/**
 * A command is a function that checks whether it applies to a state and, when a `dispatch` is
 * given, performs the edit. Called without `dispatch` it only answers "would this work".
 *
 * @group Interface
 */
export type Command = (state: EditorState, dispatch?: (tr: Transaction) => void, view?: EditorView) => boolean;

/* ---- selections -------------------------------------------------------------------------- */

/**
 * The base of every selection: an anchor, a head and the resolved positions around them.
 *
 * @group Interface
 */
export abstract class Selection {
    constructor(
        readonly $anchor: ResolvedPos,
        readonly $head: ResolvedPos
    ) {}

    get anchor(): number {
        return this.$anchor.pos;
    }

    get head(): number {
        return this.$head.pos;
    }

    get from(): number {
        return this.$from.pos;
    }

    get to(): number {
        return this.$to.pos;
    }

    get $from(): ResolvedPos {
        return this.$anchor.pos <= this.$head.pos ? this.$anchor : this.$head;
    }

    get $to(): ResolvedPos {
        return this.$anchor.pos > this.$head.pos ? this.$anchor : this.$head;
    }

    get empty(): boolean {
        return this.from === this.to;
    }

    /**
     * Whether the browser's own selection draws this one. Selections the editor paints itself - a
     * block of cells, a gap between blocks - are not visible to the browser.
     */
    get visible(): boolean {
        return true;
    }

    abstract map(doc: Node, mapping: Mapping): Selection;

    abstract eq(other: Selection): boolean;

    content(): Slice {
        return this.$from.doc.slice(this.from, this.to, true);
    }

    /**
     * Replaces the selection with a slice - the paste path.
     */
    replace(tr: Transaction, content: Slice = Slice.empty): void {
        let lastNode = content.content.lastChild;
        let lastParent: Node | null = null;

        for (let i = 0; i < content.openEnd; i++) {
            lastParent = lastNode;
            lastNode = lastNode!.lastChild;
        }

        tr.replaceRange(this.from, this.to, content);
        selectionToInsertionEnd(tr, (lastNode ? lastNode.isInline : lastParent && lastParent.isTextblock) ? -1 : 1);
    }

    /**
     * Replaces the selection with one node.
     */
    replaceWith(tr: Transaction, node: Node): void {
        tr.replaceRangeWith(this.from, this.to, node);
        selectionToInsertionEnd(tr, node.isInline ? -1 : 1);
    }

    /**
     * Finds a selection near a position, looking in the given direction first.
     */
    static near($pos: ResolvedPos, bias = 1): Selection {
        return this.findFrom($pos, bias) || this.findFrom($pos, -bias) || new AllSelection($pos.node(0));
    }

    static atStart(doc: Node): Selection {
        return findSelectionIn(doc, doc, 0, 0, 1) || new AllSelection(doc);
    }

    static atEnd(doc: Node): Selection {
        return findSelectionIn(doc, doc, doc.content.size, doc.childCount, -1) || new AllSelection(doc);
    }

    static findFrom($pos: ResolvedPos, dir: number, textOnly = false): Selection | null {
        const inner = $pos.parent.inlineContent ? new TextSelection($pos) : findSelectionIn($pos.node(0), $pos.parent, $pos.pos, $pos.index(), dir, textOnly);

        if (inner) return inner;

        for (let depth = $pos.depth - 1; depth >= 0; depth--) {
            const found =
                dir < 0 ? findSelectionIn($pos.node(0), $pos.node(depth), $pos.before(depth + 1), $pos.index(depth), dir, textOnly) : findSelectionIn($pos.node(0), $pos.node(depth), $pos.after(depth + 1), $pos.index(depth) + 1, dir, textOnly);

            if (found) return found;
        }

        return null;
    }

    /**
     * A text selection between two positions, moved to the nearest place text can be.
     */
    static between($anchor: ResolvedPos, $head: ResolvedPos, bias?: number): Selection {
        const dPos = $anchor.pos - $head.pos;

        if (!bias || dPos) bias = dPos >= 0 ? 1 : -1;

        if (!$head.parent.inlineContent) {
            const found = Selection.findFrom($head, bias, true) || Selection.findFrom($head, -bias, true);

            if (found) $head = found.$head;
            else return Selection.near($head, bias);
        }

        if (!$anchor.parent.inlineContent) {
            if (dPos === 0) {
                $anchor = $head;
            } else {
                $anchor = (Selection.findFrom($anchor, -bias, true) || Selection.findFrom($anchor, bias, true))!.$anchor;

                if ($anchor.pos < $head.pos !== dPos < 0) $anchor = $head;
            }
        }

        return new TextSelection($anchor, $head);
    }
}

function findSelectionIn(doc: Node, node: Node, pos: number, index: number, dir: number, text = false): Selection | null {
    if (node.inlineContent) return TextSelection.create(doc, pos);

    for (let i = index - (dir > 0 ? 0 : 1); dir > 0 ? i < node.childCount : i >= 0; i += dir) {
        const child = node.child(i);

        if (!child.isAtom) {
            const inner = findSelectionIn(doc, child, pos + dir, dir < 0 ? child.childCount : 0, dir, text);

            if (inner) return inner;
        } else if (!text && NodeSelection.isSelectable(child)) {
            return NodeSelection.create(doc, pos - (dir < 0 ? child.nodeSize : 0));
        }

        pos += child.nodeSize * dir;
    }

    return null;
}

function selectionToInsertionEnd(tr: Transaction, bias: number): void {
    const end = tr.insertEnd;

    if (end == null || !tr.docChanged) return;

    tr.setSelection(Selection.near(tr.doc.resolve(Math.min(end, tr.doc.content.size)), bias));
}

/**
 * A caret or a range of text.
 *
 * @group Interface
 */
export class TextSelection extends Selection {
    constructor($anchor: ResolvedPos, $head: ResolvedPos = $anchor) {
        super($anchor, $head);
    }

    get $cursor(): ResolvedPos | null {
        return this.$anchor.pos === this.$head.pos ? this.$head : null;
    }

    map(doc: Node, mapping: Mapping): Selection {
        const $head = doc.resolve(mapping.map(this.head));

        if (!$head.parent.inlineContent) return Selection.near($head);

        const $anchor = doc.resolve(mapping.map(this.anchor));

        return new TextSelection($anchor.parent.inlineContent ? $anchor : $head, $head);
    }

    override replace(tr: Transaction, content: Slice = Slice.empty): void {
        super.replace(tr, content);

        if (content === Slice.empty) {
            const marks = this.$from.marksAcross(this.$to);

            if (marks) tr.ensureMarks(marks);
        }
    }

    eq(other: Selection): boolean {
        return other instanceof TextSelection && other.anchor === this.anchor && other.head === this.head;
    }

    static create(doc: Node, anchor: number, head: number = anchor): TextSelection {
        const $anchor = doc.resolve(anchor);

        return new TextSelection($anchor, head === anchor ? $anchor : doc.resolve(head));
    }

    static between($anchor: ResolvedPos, $head: ResolvedPos, bias?: number): Selection {
        return Selection.between($anchor, $head, bias);
    }
}

/**
 * A single node selected as a whole - an image, a rule, a table.
 *
 * @group Interface
 */
export class NodeSelection extends Selection {
    readonly node: Node;

    constructor($pos: ResolvedPos) {
        const node = $pos.nodeAfter!;

        super($pos, $pos.node(0).resolve($pos.pos + node.nodeSize));

        this.node = node;
    }

    map(doc: Node, mapping: Mapping): Selection {
        const { pos, deleted } = mapping.mapResult(this.anchor);
        const $pos = doc.resolve(pos);

        if (deleted) return Selection.near($pos);

        return new NodeSelection($pos);
    }

    override content(): Slice {
        return new Slice(Fragment.from(this.node), 0, 0);
    }

    eq(other: Selection): boolean {
        return other instanceof NodeSelection && other.anchor === this.anchor;
    }

    static create(doc: Node, from: number): NodeSelection {
        return new NodeSelection(doc.resolve(from));
    }

    static isSelectable(node: Node): boolean {
        return !node.isText && (node.type.spec as any).selectable !== false;
    }
}

/**
 * The whole document.
 *
 * @group Interface
 */
export class AllSelection extends Selection {
    constructor(doc: Node) {
        super(doc.resolve(0), doc.resolve(doc.content.size));
    }

    override replace(tr: Transaction, content: Slice = Slice.empty): void {
        if (content === Slice.empty) {
            tr.delete(0, tr.doc.content.size);

            const sel = Selection.atStart(tr.doc);

            if (!sel.eq(tr.selection)) tr.setSelection(sel);
        } else {
            super.replace(tr, content);
        }
    }

    map(doc: Node): Selection {
        return new AllSelection(doc);
    }

    eq(other: Selection): boolean {
        return other instanceof AllSelection;
    }
}

/* ---- transactions ------------------------------------------------------------------------ */

const UPDATED_SEL = 1;
const UPDATED_MARKS = 2;
const UPDATED_SCROLL = 4;

/**
 * A batch of edits to apply to a state in one go: document changes, the selection to end up with,
 * the stored marks and free-form metadata. Everything a user action does is one transaction, which
 * is what makes it one step of undo.
 *
 * @group Interface
 */
export class Transaction extends Transform {
    time: number;

    private curSelection: Selection;

    private curSelectionFor = 0;

    private updated = 0;

    private meta: Record<string, unknown> = Object.create(null);

    storedMarks: readonly Mark[] | null;

    constructor(state: EditorState) {
        super(state.doc);

        this.time = Date.now();
        this.curSelection = state.selection;
        this.storedMarks = state.storedMarks;
    }

    protected override docEdited(): void {
        this.storedMarks = null;
        this.updated &= ~UPDATED_MARKS;
    }

    get selection(): Selection {
        if (this.curSelectionFor < this.mapping.maps.length) {
            this.curSelection = this.curSelection.map(this.doc, this.mapping.slice(this.curSelectionFor));
            this.curSelectionFor = this.mapping.maps.length;
        }

        return this.curSelection;
    }

    setSelection(selection: Selection): this {
        if (selection.$from.doc !== this.doc) throw new RangeError('Selection passed to setSelection must point at the current document');

        this.curSelection = selection;
        this.curSelectionFor = this.mapping.maps.length;
        this.updated = (this.updated | UPDATED_SEL) & ~UPDATED_MARKS;
        this.storedMarks = null;

        return this;
    }

    get selectionSet(): boolean {
        return (this.updated & UPDATED_SEL) > 0;
    }

    setStoredMarks(marks: readonly Mark[] | null): this {
        this.storedMarks = marks;
        this.updated |= UPDATED_MARKS;

        return this;
    }

    ensureMarks(marks: readonly Mark[]): this {
        if (!Mark.sameSet(this.storedMarks || this.selection.$from.marks(), marks)) this.setStoredMarks(marks);

        return this;
    }

    addStoredMark(mark: Mark): this {
        return this.ensureMarks(mark.addToSet(this.storedMarks || this.selection.$head.marks()));
    }

    removeStoredMark(mark: Mark | MarkType): this {
        return this.ensureMarks(mark.removeFromSet(this.storedMarks || this.selection.$head.marks()));
    }

    get storedMarksSet(): boolean {
        return (this.updated & UPDATED_MARKS) > 0;
    }

    setTime(time: number): this {
        this.time = time;

        return this;
    }

    setMeta(key: string | { key: string }, value: unknown): this {
        this.meta[typeof key === 'string' ? key : key.key] = value;

        return this;
    }

    getMeta(key: string | { key: string }): any {
        return this.meta[typeof key === 'string' ? key : key.key];
    }

    scrollIntoView(): this {
        this.updated |= UPDATED_SCROLL;

        return this;
    }

    get scrolledIntoView(): boolean {
        return (this.updated & UPDATED_SCROLL) > 0;
    }

    /**
     * Replaces the selection with a slice.
     */
    replaceSelection(slice: Slice): this {
        this.selection.replace(this, slice);

        return this;
    }

    /**
     * Replaces the selection with a node, which takes on the marks the typed text would get.
     */
    replaceSelectionWith(node: Node, inheritMarks = true): this {
        const selection = this.selection;

        if (inheritMarks !== false) node = node.mark(this.storedMarks || (selection.empty ? selection.$from.marks() : selection.$from.marksAcross(selection.$to) || Mark.none));

        selection.replaceWith(this, node);

        return this;
    }

    deleteSelection(): this {
        this.selection.replace(this);

        return this;
    }

    insertText(text: string, from?: number, to?: number): this {
        const schema = this.doc.type.schema;

        if (from == null) {
            if (!text) return this.deleteSelection();

            return this.replaceSelectionWith(schema.text(text), true);
        }

        if (to == null) to = from;

        if (!text) return this.deleteRange(from, to);

        let marks = this.storedMarks;

        if (!marks) {
            const $from = this.doc.resolve(from);

            marks = to === from ? $from.marks() : $from.marksAcross(this.doc.resolve(to));
        }

        this.replaceRangeWith(from, to, schema.text(text, marks));

        if (!this.selection.empty) this.setSelection(Selection.near(this.selection.$to));

        return this;
    }

    /**
     * Appends the document of another transaction, run against the state this one produces, to
     * this one - one undo step for a command that had to be tried in two stages.
     */
    appendTransaction(other: Transaction): this {
        this.replaceDoc(other.doc);

        return this.setSelection(other.selection.map(this.doc, new Mapping()));
    }
}

/* ---- plugins ----------------------------------------------------------------------------- */

/**
 * What a plugin can hook into on the view: its keys, its DOM events, the decorations it paints and
 * the clipboard.
 *
 * @group Interface
 */
export interface EditorProps<P = any> {
    handleDOMEvents?: { [event: string]: (view: EditorView, event: any) => boolean | void };
    handleKeyDown?: (this: P, view: EditorView, event: KeyboardEvent) => boolean | void;
    handleKeyPress?: (this: P, view: EditorView, event: KeyboardEvent) => boolean | void;
    handleTextInput?: (this: P, view: EditorView, from: number, to: number, text: string, deflt: () => Transaction) => boolean | void;
    handleClick?: (this: P, view: EditorView, pos: number, event: MouseEvent) => boolean | void;
    handleClickOn?: (this: P, view: EditorView, pos: number, node: Node, nodePos: number, event: MouseEvent, direct: boolean) => boolean | void;
    handleDoubleClick?: (this: P, view: EditorView, pos: number, event: MouseEvent) => boolean | void;
    handlePaste?: (this: P, view: EditorView, event: ClipboardEvent, slice: Slice) => boolean | void;
    handleDrop?: (this: P, view: EditorView, event: DragEvent, slice: Slice, moved: boolean) => boolean | void;
    createSelectionBetween?: (this: P, view: EditorView, $anchor: ResolvedPos, $head: ResolvedPos) => Selection | null;
    domParser?: DOMParser;
    transformPastedHTML?: (this: P, html: string, view: EditorView) => string;
    transformPasted?: (this: P, slice: Slice, view: EditorView) => Slice;
    clipboardTextSerializer?: (this: P, content: Slice, view: EditorView) => string;
    decorations?: (this: P, state: EditorState) => DecorationSet | null | undefined;
    nodeViews?: { [node: string]: NodeViewConstructor };
    attributes?: { [attr: string]: string } | ((state: EditorState) => { [attr: string]: string } | null | undefined);
    editable?: (this: P, state: EditorState) => boolean;
}

/**
 * What a plugin keeps next to the editor state: an initial value and how a transaction changes it.
 *
 * @group Interface
 */
export interface StateField<T> {
    init: (config: { doc?: Node; schema: Schema; selection?: Selection }, instance: EditorState) => T;
    apply: (tr: Transaction, value: T, oldState: EditorState, newState: EditorState) => T;
}

/**
 * A plugin's hold on the live view: told after every update, told when the view goes away.
 *
 * @group Interface
 */
export interface PluginView {
    update?: (view: EditorView, prevState: EditorState) => void;
    destroy?: () => void;
}

/**
 * Everything a plugin can declare.
 *
 * @group Interface
 */
export interface PluginSpec<T = any> {
    props?: EditorProps<Plugin<T>>;
    state?: StateField<T>;
    key?: PluginKey;
    view?: (view: EditorView) => PluginView;
    filterTransaction?: (tr: Transaction, state: EditorState) => boolean;
    appendTransaction?: (transactions: readonly Transaction[], oldState: EditorState, newState: EditorState) => Transaction | null | undefined | void;
    [key: string]: any;
}

let keyCounter = 0;

function createKey(name: string): string {
    return `${name}$${keyCounter++}`;
}

/**
 * A plugin: behaviour and state attached to an editor. Everything the editor does beyond the bare
 * document - history, key bindings, input rules, tables, the placeholder - is one.
 *
 * @group Interface
 */
export class Plugin<T = any> {
    readonly props: EditorProps<Plugin<T>>;

    readonly key: string;

    constructor(readonly spec: PluginSpec<T>) {
        this.props = spec.props || {};
        this.key = spec.key ? spec.key.key : createKey('plugin');
    }

    getState(state: EditorState): T | undefined {
        return state.pluginState.get(this.key) as T | undefined;
    }
}

/**
 * A name to look a plugin, or its state, up by.
 *
 * @group Interface
 */
export class PluginKey<T = any> {
    readonly key: string;

    constructor(name = 'key') {
        this.key = createKey(name);
    }

    get(state: EditorState): Plugin<T> | undefined {
        return state.plugins.find((plugin) => plugin.key === this.key);
    }

    getState(state: EditorState): T | undefined {
        return state.pluginState.get(this.key) as T | undefined;
    }
}

/* ---- state ------------------------------------------------------------------------------- */

/**
 * The configuration an editor state is created from.
 *
 * @group Interface
 */
export interface EditorStateConfig {
    schema?: Schema;
    doc?: Node;
    selection?: Selection;
    storedMarks?: readonly Mark[] | null;
    plugins?: readonly Plugin[];
}

/**
 * The whole state of an editor: document, selection, stored marks and the state of every plugin.
 * States are immutable; a transaction produces the next one.
 *
 * @group Interface
 */
export class EditorState {
    readonly doc!: Node;

    readonly selection!: Selection;

    readonly storedMarks!: readonly Mark[] | null;

    readonly scrollToSelection: number = 0;

    readonly pluginState = new Map<string, unknown>();

    private constructor(
        readonly schema: Schema,
        readonly plugins: readonly Plugin[]
    ) {}

    get tr(): Transaction {
        return new Transaction(this);
    }

    static create(config: EditorStateConfig): EditorState {
        const schema = config.schema ?? config.doc!.type.schema;
        const instance = new EditorState(schema, config.plugins ?? []);
        const doc = config.doc ?? schema.topNodeType.createAndFill()!;

        Object.assign(instance, { doc, selection: config.selection ?? Selection.atStart(doc), storedMarks: config.storedMarks ?? null });

        for (const plugin of instance.plugins) {
            if (plugin.spec.state) instance.pluginState.set(plugin.key, plugin.spec.state.init({ doc, schema, selection: instance.selection }, instance));
        }

        return instance;
    }

    /**
     * The same document and selection under a different list of plugins. State of the plugins that
     * stay is kept; new ones are initialised.
     */
    reconfigure(config: { plugins?: readonly Plugin[] }): EditorState {
        const instance = new EditorState(this.schema, config.plugins ?? this.plugins);

        Object.assign(instance, { doc: this.doc, selection: this.selection, storedMarks: this.storedMarks });

        for (const plugin of instance.plugins) {
            if (!plugin.spec.state) continue;

            if (this.pluginState.has(plugin.key)) instance.pluginState.set(plugin.key, this.pluginState.get(plugin.key));
            else instance.pluginState.set(plugin.key, plugin.spec.state.init({ doc: this.doc, schema: this.schema, selection: this.selection }, instance));
        }

        return instance;
    }

    apply(tr: Transaction): EditorState {
        return this.applyTransaction(tr).state;
    }

    private filterTransaction(tr: Transaction, ignore = -1): boolean {
        for (let i = 0; i < this.plugins.length; i++) {
            if (i !== ignore) {
                const plugin = this.plugins[i];

                if (plugin.spec.filterTransaction && !plugin.spec.filterTransaction.call(plugin, tr, this)) return false;
            }
        }

        return true;
    }

    /**
     * Applies a transaction and then every transaction the plugins append in answer, until none do.
     */
    applyTransaction(rootTr: Transaction): { state: EditorState; transactions: Transaction[] } {
        if (!this.filterTransaction(rootTr)) return { state: this, transactions: [] };

        const trs = [rootTr];
        let newState = this.applyInner(rootTr);
        let seen: Array<{ state: EditorState; n: number }> | null = null;

        for (;;) {
            let haveNew = false;

            for (let i = 0; i < this.plugins.length; i++) {
                const plugin = this.plugins[i];

                if (plugin.spec.appendTransaction) {
                    const n = seen ? seen[i].n : 0;
                    const oldState = seen ? seen[i].state : this;
                    const tr = n < trs.length ? plugin.spec.appendTransaction.call(plugin, n ? trs.slice(n) : trs, oldState, newState) : null;

                    if (tr && newState.filterTransaction(tr, i)) {
                        tr.setMeta('appendedTransaction', rootTr);

                        if (!seen) {
                            seen = [];

                            for (let j = 0; j < this.plugins.length; j++) seen.push(j < i ? { state: newState, n: trs.length } : { state: this, n: 0 });
                        }

                        trs.push(tr);
                        newState = newState.applyInner(tr);
                        haveNew = true;
                    }

                    if (seen) seen[i] = { state: newState, n: trs.length };
                }
            }

            if (!haveNew) return { state: newState, transactions: trs };
        }
    }

    private applyInner(tr: Transaction): EditorState {
        if (!tr.before.eq(this.doc)) throw new RangeError('Applying a mismatched transaction');

        const next = new EditorState(this.schema, this.plugins);

        Object.assign(next, {
            doc: tr.doc,
            selection: tr.selection,
            storedMarks: tr.storedMarks,
            scrollToSelection: tr.scrolledIntoView ? this.scrollToSelection + 1 : this.scrollToSelection
        });

        for (const plugin of this.plugins) {
            const field = plugin.spec.state;

            if (field) next.pluginState.set(plugin.key, field.apply(tr, this.pluginState.get(plugin.key), this, next));
        }

        return next;
    }
}
