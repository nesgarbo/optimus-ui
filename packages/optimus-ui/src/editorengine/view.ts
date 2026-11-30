import type { Decoration } from './decorations';
import type { Node, Slice } from './model';
import type { EditorProps, EditorState, Plugin, PluginView, Transaction } from './state';
import { DocDesc } from './view-desc';
import type { MergedAttrs, NodeDesc, ViewDesc } from './view-desc';
import { onCopy, onDragEnd, onDragOver, onDragStart, onDrop, onPaste } from './view-clipboard';
import { onBeforeInput, onClick, onCompositionEnd, onCompositionStart, onDoubleClick, onKeyDown, onKeyPress, onMouseDown, onMouseUp, processMutations } from './view-input';
import { applyAttrs, renderDoc, sameAbsoluteDecos } from './view-render';
import { coordsAtPos, endOfTextblock, posAtCoords, readSelection, scrollToSelection, selectionToDOM, syncNodeSelection } from './view-selection';
import type { DOMSelectionRange } from './view-selection';

/**
 * How a node paints itself, when `toDOM` is not enough: a node that renders controls of its own,
 * keeps live state or has to take part in event handling.
 *
 * @group Interface
 */
export interface NodeView {
    /**
     * The element the node renders to.
     */
    dom: globalThis.Node;
    /**
     * Where the node's content goes, for nodes that have content.
     */
    contentDOM?: HTMLElement | null;
    /**
     * Called when the node changes. Return false to have the view rebuild the node.
     */
    update?: (node: Node, decorations: readonly Decoration[]) => boolean;
    selectNode?: () => void;
    deselectNode?: () => void;
    /**
     * Return true to keep the editor from handling an event that happened inside the node.
     */
    stopEvent?: (event: Event) => boolean;
    /**
     * Return true to ignore a DOM mutation inside the node.
     */
    ignoreMutation?: (mutation: MutationRecord) => boolean;
    destroy?: () => void;
}

/**
 * Builds the node view of one node.
 *
 * @group Interface
 */
export type NodeViewConstructor = (node: Node, view: EditorView, getPos: () => number | undefined, decorations: readonly Decoration[]) => NodeView;

/**
 * What an editor view is created from: the state, the way transactions are applied, and every
 * prop a plugin can set.
 *
 * @group Interface
 */
export interface DirectEditorProps extends EditorProps {
    state: EditorState;
    /**
     * Receives every transaction. The default applies it to the state and updates the view.
     */
    dispatchTransaction?: (tr: Transaction) => void;
    plugins?: never;
}

/**
 * The editable surface: renders the state into a contenteditable element, turns what the user does
 * into transactions and keeps the DOM selection and the state selection in step.
 *
 * Written against the engine's own model - there is no ProseMirror under it.
 *
 * @group Interface
 */
export class EditorView {
    /**
     * The contenteditable element the editor renders into.
     */
    readonly dom: HTMLElement;

    state: EditorState;

    /**
     * Set while a drag that started inside the editor is in flight.
     */
    dragging: { slice: Slice; move: boolean } | null = null;

    /**
     * Whether an IME composition is in progress.
     */
    composing = false;

    isDestroyed = false;

    /** @internal */
    docView!: DocDesc;

    /** @internal */
    selectedDesc: NodeDesc | null = null;

    /** @internal */
    lastSelRange: DOMSelectionRange | null = null;

    /** @internal */
    mouseDown: { leaf: number | null } | null = null;

    /** @internal */
    lastPointer = 0;

    /** @internal */
    shiftKey = false;

    /** @internal */
    composingBlock: NodeDesc | null = null;

    /** @internal */
    hasDirty = false;

    /** @internal */
    observer: MutationObserver | null = null;

    /** @internal */
    pendingBlocks = new Set<NodeDesc>();

    /** @internal */
    pendingFull = false;

    private _props: DirectEditorProps;

    private _editable = true;

    private pluginViews: PluginView[] = [];

    private lastDecos: Decoration[] = [];

    private appliedAttrs: MergedAttrs | null = null;

    private attrOrig: Record<string, string | null> = {};

    private cleanups: Array<() => void> = [];

    private reported = false;

    private readonly ownsDom: boolean;

    constructor(place: HTMLElement | { mount: HTMLElement } | null, props: DirectEditorProps) {
        const mount = place && 'mount' in place ? place.mount : null;
        const owner = mount?.ownerDocument ?? (place as HTMLElement | null)?.ownerDocument ?? document;

        this._props = props;
        this.state = props.state;
        this.ownsDom = !mount;
        this.dom = mount ?? owner.createElement('div');

        if (!mount && place) (place as HTMLElement).appendChild(this.dom);

        this.docView = new DocDesc(this.state.doc, this.dom);
        this._editable = this.computeEditable();
        this.updateDOMAttrs();

        const whiteSpace = getComputedStyle(this.dom).whiteSpace;

        if (!whiteSpace || whiteSpace === 'normal') this.dom.style.whiteSpace = 'pre-wrap';

        this.render(true);
        this.bindEvents();
        this.updatePluginViews(null);
        syncNodeSelection(this);
    }

    get editable(): boolean {
        return this._editable;
    }

    /**
     * The document (or shadow root) the editor lives in.
     */
    get root(): Document | ShadowRoot {
        const root = this.dom.getRootNode();

        return root.nodeType === 9 || root.nodeType === 11 ? (root as Document | ShadowRoot) : this.dom.ownerDocument;
    }

    get props(): DirectEditorProps {
        if (this._props.state !== this.state) this._props = { ...this._props, state: this.state };

        return this._props;
    }

    /**
     * Applies a transaction through `dispatchTransaction`.
     */
    readonly dispatch = (tr: Transaction): void => {
        const dispatchTransaction = this._props.dispatchTransaction;

        if (dispatchTransaction) dispatchTransaction.call(this, tr);
        else this.updateState(this.state.apply(tr));
    };

    /**
     * Shows a new state: re-renders what changed, repaints decorations, syncs the DOM selection.
     */
    updateState(state: EditorState): void {
        this.updateStateInner(state, this._props);
    }

    setProps(props: Partial<DirectEditorProps>): void {
        // `this.props` carries the current state: `_props.state` is the one the view started with once `updateState` has run.
        const next = { ...this.props, ...props } as DirectEditorProps;

        this.updateStateInner(next.state, next);
    }

    /**
     * Runs a function over the value of a prop, from the view props and then every plugin, until one
     * returns something truthy.
     */
    someProp<K extends keyof EditorProps, R>(name: K, f: (value: NonNullable<EditorProps[K]>) => R): R | undefined {
        const direct = this._props[name] as EditorProps[K];
        let value: R | undefined;

        if (direct != null && (value = f(direct as NonNullable<EditorProps[K]>))) return value;

        for (const plugin of this.state.plugins) {
            const prop = boundProp(plugin, name);

            if (prop != null && (value = f(prop as NonNullable<EditorProps[K]>))) return value;
        }

        return undefined;
    }

    hasFocus(): boolean {
        const active = this.root.activeElement;

        if (active === this.dom || (!!active && this.dom.contains(active))) return true;

        return !this.editable && selectionInside(this);
    }

    focus(): void {
        if (this.editable) this.dom.focus({ preventScroll: true });

        selectionToDOM(this, true);
    }

    /**
     * The document position at a point of the viewport, with the position of the node it is inside.
     */
    posAtCoords(coords: { left: number; top: number }): { pos: number; inside: number } | null {
        return posAtCoords(this, coords);
    }

    /**
     * The viewport rectangle of the caret at a position.
     */
    coordsAtPos(pos: number, side = 1): { left: number; right: number; top: number; bottom: number } {
        return coordsAtPos(this, Math.max(0, Math.min(pos, this.docView.size)), side);
    }

    /**
     * The DOM node and offset that stand for a document position.
     */
    domAtPos(pos: number, side = 0): { node: globalThis.Node; offset: number } {
        return this.docView.domFromPos(Math.max(0, Math.min(pos, this.docView.size)), side);
    }

    /**
     * The DOM element of the node that starts at `pos`, if rendered.
     */
    nodeDOM(pos: number): globalThis.Node | null {
        const desc = this.docView.descAt(pos);

        return desc && desc.node ? desc.nodeDOM : null;
    }

    /**
     * The document position of a DOM position, or -1.
     */
    posAtDOM(node: globalThis.Node, offset: number, bias = -1): number {
        if (!this.dom.contains(node.nodeType === 1 ? node : node.parentNode)) return -1;

        return this.docView.posFromDOM(node, offset, bias);
    }

    /**
     * Whether the cursor is at the visual end of its textblock in the given direction.
     */
    endOfTextblock(dir: 'up' | 'down' | 'left' | 'right' | 'forward' | 'backward', state: EditorState = this.state): boolean {
        return endOfTextblock(this, dir, state);
    }

    /**
     * Forces the DOM selection to be rewritten from the state, and the view to repaint.
     */
    updateSelection(): void {
        this.render(true);
        selectionToDOM(this, true);
    }

    destroy(): void {
        if (this.isDestroyed) return;

        this.isDestroyed = true;

        for (const cleanup of this.cleanups) cleanup();

        this.cleanups = [];
        this.observer?.disconnect();
        this.observer = null;

        for (const pluginView of this.pluginViews) pluginView.destroy?.();

        this.pluginViews = [];
        this.selectedDesc = null;
        this.docView.destroy();

        if (this.ownsDom) this.dom.parentNode?.removeChild(this.dom);
        else this.dom.textContent = '';
    }

    /** @internal */
    pointerActive(): boolean {
        return !!this.mouseDown || Date.now() - this.lastPointer < 100;
    }

    /**
     * Throws away the rendered DOM and renders the state again from nothing.
     *
     * @internal
     */
    rebuild(): void {
        if (this.isDestroyed) return;

        this.composingBlock = null;
        this.selectedDesc = null;
        this.pendingBlocks.clear();
        this.pendingFull = false;
        this.docView.destroy();
        this.dom.textContent = '';
        this.docView = new DocDesc(this.state.doc, this.dom);
        this.hasDirty = false;
        this.lastDecos = this.collectDecorations();

        try {
            renderDoc(this, this.docView, this.state.doc, this.lastDecos);
        } catch (error) {
            this.report(error);
        }

        this.observer?.takeRecords();
        syncNodeSelection(this);
        selectionToDOM(this);
    }

    /** @internal */
    renderNow(): void {
        this.render(true);
        selectionToDOM(this);
    }

    /** @internal */
    report(error: unknown): void {
        if (this.reported) return;

        this.reported = true;
        console.error('[optimus-ui editor]', error);
    }

    private computeEditable(): boolean {
        return !this.someProp('editable', (value) => value(this.state) === false);
    }

    private collectDecorations(): Decoration[] {
        const max = this.state.doc.content.size;
        const result: Decoration[] = [];
        const add = (set: { decorations: readonly Decoration[] } | null | undefined): void => {
            if (!set) return;

            for (const deco of set.decorations) if (deco.from >= 0 && deco.to <= max && deco.from <= deco.to) result.push(deco);
        };

        add(this._props.decorations?.call(undefined, this.state));

        for (const plugin of this.state.plugins) add(plugin.props.decorations?.call(plugin, this.state));

        return result;
    }

    private render(force: boolean): void {
        if (this.isDestroyed) return;

        const decos = this.collectDecorations();

        if (!force && !this.hasDirty && this.docView.nodeVal === this.state.doc && sameAbsoluteDecos(decos, this.lastDecos)) return;

        this.lastDecos = decos;
        this.hasDirty = false;

        try {
            renderDoc(this, this.docView, this.state.doc, decos);
        } catch (error) {
            this.report(error);
            this.rebuild();
        }

        this.observer?.takeRecords();
    }

    private updateStateInner(state: EditorState, props: DirectEditorProps): void {
        if (this.isDestroyed) return;

        const prev = this.state;
        const rebuild = props.nodeViews !== this._props.nodeViews || (state.plugins !== prev.plugins && this.pluginNodeViewsChanged(prev, state));

        this._props = props;
        this.state = state;
        this._editable = this.computeEditable();
        this.updateDOMAttrs();

        if (rebuild) this.rebuild();
        else this.render(false);

        selectionToDOM(this);
        this.updatePluginViews(prev);

        if (state.scrollToSelection > prev.scrollToSelection) {
            try {
                scrollToSelection(this);
            } catch (error) {
                this.report(error);
            }
        }
    }

    private pluginNodeViewsChanged(prev: EditorState, next: EditorState): boolean {
        const views = (state: EditorState): Array<unknown> => state.plugins.map((plugin) => plugin.props.nodeViews);
        const a = views(prev);
        const b = views(next);

        return a.length !== b.length || a.some((value, i) => value !== b[i]);
    }

    private updatePluginViews(prev: EditorState | null): void {
        if (!prev || prev.plugins !== this.state.plugins) {
            for (const pluginView of this.pluginViews) pluginView.destroy?.();

            this.pluginViews = [];

            for (const plugin of this.state.plugins) if (plugin.spec.view) this.pluginViews.push(plugin.spec.view(this));
        } else {
            for (const pluginView of this.pluginViews) pluginView.update?.(this, prev);
        }
    }

    private updateDOMAttrs(): void {
        const attrs: MergedAttrs = { nodeName: undefined, classes: [], style: '', attrs: { contenteditable: String(this._editable) } };

        this.someProp('attributes', (value) => {
            const given = typeof value === 'function' ? value(this.state) : value;

            if (!given) return undefined;

            for (const name of Object.keys(given)) {
                if (name === 'class') attrs.classes.push(...given[name].split(/\s+/).filter(Boolean));
                else if (name === 'style') attrs.style += (attrs.style ? ';' : '') + given[name];
                else if (!(name in attrs.attrs)) attrs.attrs[name] = given[name];
            }

            return undefined;
        });

        applyAttrs(this.dom, this.appliedAttrs, attrs, this.attrOrig);
        this.appliedAttrs = attrs;
    }

    private bindEvents(): void {
        const dom = this.dom;
        const doc = dom.ownerDocument;
        const handlers: Record<string, (view: EditorView, event: any) => void> = {
            keydown: onKeyDown,
            keypress: onKeyPress,
            keyup: (view, event: KeyboardEvent) => {
                view.shiftKey = event.shiftKey;
            },
            beforeinput: onBeforeInput,
            input: (view) => {
                if (!view.composing) processMutations(view, view.observer ? view.observer.takeRecords() : []);
            },
            compositionstart: onCompositionStart,
            compositionend: onCompositionEnd,
            mousedown: onMouseDown,
            mouseup: onMouseUp,
            click: onClick,
            dblclick: onDoubleClick,
            copy: onCopy,
            cut: onCopy,
            paste: onPaste,
            dragstart: onDragStart,
            dragover: onDragOver,
            dragenter: onDragOver,
            dragend: onDragEnd,
            drop: onDrop,
            focus: (view) => view.dom.classList.add('ProseMirror-focused'),
            blur: (view) => view.dom.classList.remove('ProseMirror-focused'),
            compositionupdate: noop,
            dragleave: noop,
            contextmenu: noop,
            touchstart: noop,
            touchend: noop,
            selectstart: noop
        };

        for (const type of Object.keys(handlers)) {
            const handler = handlers[type];
            const listener = (event: Event): void => {
                if (this.isDestroyed) return;

                try {
                    if (!eventBelongsToView(this, event)) return;

                    if (runCustomHandler(this, event)) return;

                    if (!this.editable && EDIT_EVENTS.has(type)) return;

                    handler(this, event);
                } catch (error) {
                    this.report(error);
                    this.rebuild();
                }
            };

            dom.addEventListener(type, listener);
            this.cleanups.push(() => dom.removeEventListener(type, listener));
        }

        const onSelectionChange = (): void => {
            if (this.isDestroyed) return;

            try {
                readSelection(this);
            } catch (error) {
                this.report(error);
            }
        };
        const onMouseUpAnywhere = (): void => {
            if (this.mouseDown && !this.isDestroyed) {
                try {
                    onMouseUp(this);
                } catch (error) {
                    this.report(error);
                }
            }
        };

        doc.addEventListener('selectionchange', onSelectionChange);
        doc.addEventListener('mouseup', onMouseUpAnywhere, true);
        this.cleanups.push(
            () => doc.removeEventListener('selectionchange', onSelectionChange),
            () => doc.removeEventListener('mouseup', onMouseUpAnywhere, true)
        );

        this.observer = new MutationObserver((records) => {
            if (this.isDestroyed) return;

            try {
                processMutations(this, records);
            } catch (error) {
                this.report(error);
                this.rebuild();
            }
        });
        this.observer.observe(dom, { childList: true, characterData: true, subtree: true });
    }
}

const EDIT_EVENTS = new Set(['beforeinput', 'input', 'keypress', 'compositionstart', 'compositionupdate', 'compositionend', 'cut', 'paste', 'drop']);

function noop(): void {}

const boundProps = new WeakMap<Plugin, Record<string, unknown>>();

function boundProp(plugin: Plugin, name: string): unknown {
    let cache = boundProps.get(plugin);

    if (!cache) {
        cache = {};
        boundProps.set(plugin, cache);
    }

    if (!(name in cache)) {
        const raw = (plugin.props as Record<string, unknown>)[name];

        cache[name] = typeof raw === 'function' ? raw.bind(plugin) : raw;
    }

    return cache[name];
}

function selectionInside(view: EditorView): boolean {
    const sel = (view.root as Document & { getSelection?: () => Selection | null }).getSelection?.() ?? view.dom.ownerDocument.getSelection();

    return !!sel && !!sel.anchorNode && view.dom.contains(sel.anchorNode);
}

const FORM_CONTROL = /^(INPUT|TEXTAREA|SELECT|BUTTON)$/;

/**
 * Whether an event should be handled by the editor, or belongs to something living inside it
 * (a node view that asked for its events, a widget, a form control).
 */
function eventBelongsToView(view: EditorView, event: Event): boolean {
    if (!event.bubbles) return true;

    if (event.defaultPrevented) return false;

    for (let node = event.target as globalThis.Node | null; node && node !== view.dom; node = node.parentNode) {
        if (node.nodeType === 11) return false;

        if (node.nodeType === 1 && FORM_CONTROL.test(node.nodeName) && node !== view.dom) return false;

        const desc = (node as unknown as { __pViewDesc?: ViewDesc }).__pViewDesc;

        if (desc && desc.stopEvent(event)) return false;
    }

    return true;
}

function runCustomHandler(view: EditorView, event: Event): boolean {
    return !!view.someProp('handleDOMEvents', (handlers) => {
        const handler = handlers[event.type];

        return handler ? handler(view, event) || event.defaultPrevented : false;
    });
}
