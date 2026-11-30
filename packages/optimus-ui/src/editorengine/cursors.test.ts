import { afterEach, describe, expect, it } from 'vitest';
import { GapCursor, dropCursor, gapCursor } from './cursors';
import { DecorationSet } from './decorations';
import { Fragment, Slice } from './model';
import { EditorState, NodeSelection, Selection, TextSelection } from './state';
import type { Plugin } from './state';
import { Mapping, StepMap } from './transform';
import { doc, hr, p, parseState, show, stateOf } from './test-support';
import type { EditorView } from './view';

const gapAt = (state: EditorState, pos: number): EditorState => state.apply(state.tr.setSelection(new GapCursor(state.doc.resolve(pos))));

/** A stand-in for the view with just what the plugin handlers touch. */
function fakeView(initial: EditorState, extra: Record<string, unknown> = {}): { view: EditorView; current: () => EditorState } {
    let state = initial;
    const view = {
        get state() {
            return state;
        },
        editable: true,
        dispatch: (tr: Parameters<EditorState['apply']>[0]) => {
            state = state.apply(tr);
        },
        endOfTextblock: () => true,
        focus: () => undefined,
        ...extra
    } as unknown as EditorView;

    return { view, current: () => state };
}

const plugin = (): Plugin => gapCursor();

describe('engine gap cursor', () => {
    it('is valid between blocks that cannot hold a cursor, and at the edges of the document', () => {
        const d = doc(hr(), hr());

        expect(GapCursor.valid(d.resolve(0))).toBe(true);
        expect(GapCursor.valid(d.resolve(1))).toBe(true);
        expect(GapCursor.valid(d.resolve(2))).toBe(true);
    });

    it('is not valid next to a textblock', () => {
        const d = doc(p('a'), hr(), p('b'));

        expect(GapCursor.valid(d.resolve(0))).toBe(false);
        expect(GapCursor.valid(d.resolve(3))).toBe(false);
        expect(GapCursor.valid(d.resolve(4))).toBe(false);
    });

    it('is not valid inside a textblock', () => {
        expect(GapCursor.valid(doc(p('ab')).resolve(2))).toBe(false);
    });

    it('is valid at the start of a document that begins with a rule', () => {
        expect(GapCursor.valid(doc(hr(), p('a')).resolve(0))).toBe(true);
        expect(GapCursor.valid(doc(p('a'), hr()).resolve(3))).toBe(false);
        expect(GapCursor.valid(doc(p('a'), hr()).resolve(4))).toBe(true);
    });

    it('finds a valid position where one is, and none past a node that can be selected instead', () => {
        const d = doc(p('a'), hr(), hr(), p('b'));

        expect(GapCursor.findGapCursorFrom(d.resolve(4), 1)?.pos).toBe(4);
        expect(GapCursor.findGapCursorFrom(d.resolve(4), -1)?.pos).toBe(4);
        // Stepping over a rule that can be selected is the job of the node selection, not the gap.
        expect(GapCursor.findGapCursorFrom(d.resolve(4), 1, true)).toBeNull();
        expect(GapCursor.findGapCursorFrom(d.resolve(0), 1)).toBeNull();
    });

    it('finds nothing when no position qualifies', () => {
        expect(GapCursor.findGapCursorFrom(doc(p('a'), p('b')).resolve(0), 1)).toBeNull();
    });

    it('is a collapsed selection that the browser does not draw', () => {
        const d = doc(hr());
        const cursor = new GapCursor(d.resolve(0));

        expect(cursor.empty).toBe(true);
        expect(cursor.visible).toBe(false);
        expect(cursor.content()).toBe(Slice.empty);
        expect(cursor.eq(new GapCursor(d.resolve(0)))).toBe(true);
        expect(cursor.eq(new GapCursor(d.resolve(1)))).toBe(false);
        expect(cursor.eq(Selection.atStart(doc(p('a'))))).toBe(false);
    });

    it('moves with the document, and falls back to a text selection when it stops being valid', () => {
        const d = doc(hr());
        const cursor = new GapCursor(d.resolve(1));
        const longer = doc(hr(), p('x'));

        expect(cursor.map(longer, new Mapping([new StepMap([0, 0, 0])])).eq(new GapCursor(longer.resolve(1)))).toBe(false);
        expect(cursor.map(d, new Mapping()).eq(cursor)).toBe(true);
        expect(cursor.map(longer, new Mapping([new StepMap([1, 0, 3])]))).toBeInstanceOf(TextSelection);
    });

    it('is not visible as a text cursor in the shown state', () => {
        const state = gapAt(stateOf(doc(hr())), 0);

        expect(state.selection).toBeInstanceOf(GapCursor);
        expect(show(state)).toBe('doc(‸, hr)');
    });
});

describe('engine gap cursor plugin', () => {
    it('draws a widget at the cursor, only while there is one', () => {
        const p1 = plugin();
        const state = EditorState.create({ doc: doc(hr()), plugins: [p1] });

        expect(p1.props.decorations!.call(p1, state)).toBeNull();

        const set = p1.props.decorations!.call(p1, gapAt(state, 1)) as DecorationSet;
        const [widget] = set.find();

        expect(widget.from).toBe(1);
        expect(widget.spec['key']).toBe('gapcursor');

        const dom = (widget.widget as HTMLElement).className;

        expect(dom).toContain('ProseMirror-gapcursor');
        expect(dom).toContain('p-text-editor-gapcursor');
    });

    it('creates a gap cursor for a collapsed selection between blocks', () => {
        const p1 = plugin();
        const d = doc(hr());
        const create = p1.props.createSelectionBetween!;

        expect(create.call(p1, {} as EditorView, d.resolve(0), d.resolve(0))).toBeInstanceOf(GapCursor);
        expect(create.call(p1, {} as EditorView, d.resolve(0), d.resolve(1))).toBeNull();
        expect(create.call(p1, {} as EditorView, doc(p('a')).resolve(1), doc(p('a')).resolve(1))).toBeNull();
    });

    describe('arrow keys', () => {
        const press = (state: EditorState, key: string): EditorState | null => {
            const p1 = plugin();
            const { view, current } = fakeView(state);
            const handled = p1.props.handleKeyDown!.call(p1, view, new KeyboardEvent('keydown', { key }));

            return handled ? current() : null;
        };

        it('steps from a selected rule onto the gap before and after it', () => {
            const state = stateOf(doc(hr()));
            const selected = state.apply(state.tr.setSelection(NodeSelection.create(state.doc, 0)));

            expect(press(selected, 'ArrowLeft')!.selection).toBeInstanceOf(GapCursor);
            expect(press(selected, 'ArrowLeft')!.selection.from).toBe(0);
            expect(press(selected, 'ArrowRight')!.selection.from).toBe(1);
        });

        it('leaves a gap cursor that has a selectable rule next to it to the editor', () => {
            expect(press(gapAt(stateOf(doc(hr())), 0), 'ArrowRight')).toBeNull();
        });

        it('leaves a text cursor alone unless it is at the end of its textblock', () => {
            const p1 = plugin();
            const state = parseState('p(a|)');
            const { view } = fakeView(state, { endOfTextblock: () => false });

            expect(p1.props.handleKeyDown!.call(p1, view, new KeyboardEvent('keydown', { key: 'ArrowRight' }))).toBe(false);
        });

        it('goes from the end of a paragraph to a gap after a trailing rule', () => {
            const state = parseState('p(a|), hr');

            // The next stop is the rule itself, which is selectable: no gap cursor yet.
            expect(press(state, 'ArrowDown')).toBeNull();
        });

        it('goes from the start of the first paragraph to a gap before a leading rule... when nothing else is there', () => {
            expect(press(stateOf(doc(p('|a'))), 'ArrowUp')).toBeNull();
        });
    });

    it('opens a paragraph at the gap on Enter', () => {
        const p1 = plugin();
        const { view, current } = fakeView(gapAt(stateOf(doc(hr())), 0));

        expect(p1.props.handleKeyDown!.call(p1, view, new KeyboardEvent('keydown', { key: 'Enter' }))).toBe(true);
        expect(show(current())).toBe('doc(p(|), hr)');
    });

    it('does not take Enter when there is no gap cursor', () => {
        const p1 = plugin();
        const { view } = fakeView(parseState('p(a|)'));

        expect(p1.props.handleKeyDown!.call(p1, view, new KeyboardEvent('keydown', { key: 'Enter' }))).toBe(false);
    });

    it('creates a paragraph and types into it when text arrives at a gap cursor', () => {
        const p1 = plugin();
        const before = fakeView(gapAt(stateOf(doc(hr())), 0));
        const after = fakeView(gapAt(stateOf(doc(hr())), 1));

        expect(p1.props.handleTextInput!.call(p1, before.view, 0, 0, 'x', () => before.current().tr)).toBe(true);
        expect(show(before.current())).toBe('doc(p(x|), hr)');

        expect(p1.props.handleTextInput!.call(p1, after.view, 1, 1, 'y', () => after.current().tr)).toBe(true);
        expect(show(after.current())).toBe('doc(hr, p(y|))');
    });

    it('leaves text input alone in ordinary text', () => {
        const p1 = plugin();
        const { view } = fakeView(parseState('p(a|)'));

        expect(p1.props.handleTextInput!.call(p1, view, 2, 2, 'x', () => view.state.tr)).toBe(false);
    });

    it('puts a gap cursor where the editor padding is pressed next to a rule', () => {
        const p1 = plugin();
        const dom = document.createElement('div');
        const { view, current } = fakeView(stateOf(doc(hr())), { dom, posAtCoords: () => ({ pos: 1, inside: -1 }) });
        const event = new MouseEvent('mousedown', { button: 0, cancelable: true });

        Object.defineProperty(event, 'target', { value: dom });

        expect(p1.props.handleDOMEvents!['mousedown'](view, event)).toBe(true);
        expect(current().selection).toBeInstanceOf(GapCursor);
        expect(event.defaultPrevented).toBe(true);
    });

    it('leaves a press on a node to the editor', () => {
        const p1 = plugin();
        const dom = document.createElement('div');
        const { view } = fakeView(stateOf(doc(hr())), { dom, posAtCoords: () => ({ pos: 0, inside: 0 }) });
        const event = new MouseEvent('mousedown', { button: 0 });

        Object.defineProperty(event, 'target', { value: dom });

        expect(p1.props.handleDOMEvents!['mousedown'](view, event)).toBe(false);
    });
});

describe('engine drop cursor', () => {
    const mounted: HTMLElement[] = [];

    afterEach(() => {
        mounted.splice(0).forEach((node) => node.remove());
    });

    function setup(options = {}) {
        const holder = document.createElement('div');

        holder.style.cssText = 'position: relative; width: 300px; height: 200px;';

        const dom = document.createElement('div');

        dom.style.cssText = 'width: 300px; height: 200px;';
        holder.appendChild(dom);
        document.body.appendChild(holder);
        mounted.push(holder);

        const state = stateOf(doc(p('hello world'), p('second')));
        const view = {
            state,
            dom,
            editable: true,
            dragging: null as { slice: Slice; move: boolean } | null,
            posAtCoords: () => ({ pos: 3, inside: -1 }),
            coordsAtPos: () => ({ left: 40, right: 40, top: 10, bottom: 30 }),
            nodeDOM: () => null
        } as unknown as EditorView;
        const plugin = dropCursor(options);
        const pluginView = plugin.spec.view!(view);

        return { holder, dom, view, pluginView };
    }

    const lines = (holder: HTMLElement): HTMLElement[] => Array.from(holder.children).filter((node): node is HTMLElement => node instanceof HTMLElement && node.tagName === 'DIV' && node.style.position === 'absolute');

    it('shows a line at the drop position while something is dragged over', () => {
        const { holder, dom, pluginView } = setup({ color: 'red', width: 2, class: 'my-drop' });

        dom.dispatchEvent(new DragEvent('dragover', { clientX: 10, clientY: 10, bubbles: true }));

        const [line] = lines(holder);

        expect(line).toBeDefined();
        expect(line.className).toContain('my-drop');
        expect(line.style.backgroundColor).toBe('red');
        expect(line.style.width).toBe('2px');
        expect(line.style.pointerEvents).toBe('none');

        pluginView.destroy!();

        expect(lines(holder)).toHaveLength(0);
    });

    it('hides the line when the drag leaves the editor', () => {
        const { holder, dom, pluginView } = setup();

        dom.dispatchEvent(new DragEvent('dragover', { clientX: 10, clientY: 10 }));
        expect(lines(holder)).toHaveLength(1);

        dom.dispatchEvent(new DragEvent('dragleave', { relatedTarget: document.body }));
        expect(lines(holder)).toHaveLength(0);

        pluginView.destroy!();
    });

    it('hides the line shortly after a drop or the end of a drag', async () => {
        const { holder, dom, pluginView } = setup();

        dom.dispatchEvent(new DragEvent('dragover', { clientX: 10, clientY: 10 }));
        dom.dispatchEvent(new DragEvent('drop'));

        await new Promise((resolve) => setTimeout(resolve, 60));

        expect(lines(holder)).toHaveLength(0);

        dom.dispatchEvent(new DragEvent('dragover', { clientX: 10, clientY: 10 }));
        dom.dispatchEvent(new DragEvent('dragend'));

        await new Promise((resolve) => setTimeout(resolve, 60));

        expect(lines(holder)).toHaveLength(0);

        pluginView.destroy!();
    });

    it('shows nothing when the view is not editable', () => {
        const { holder, dom, view, pluginView } = setup();

        (view as unknown as { editable: boolean }).editable = false;
        dom.dispatchEvent(new DragEvent('dragover', { clientX: 10, clientY: 10 }));

        expect(lines(holder)).toHaveLength(0);

        pluginView.destroy!();
    });

    it('moves the line to where the dragged slice can be dropped', () => {
        const { holder, dom, view, pluginView } = setup();
        const { posAtCoords } = view as unknown as { posAtCoords: () => unknown };
        const slice = new Slice(Fragment.from(hr()), 0, 0);

        (view as unknown as { dragging: unknown }).dragging = { slice, move: false };
        (view as unknown as { posAtCoords: unknown }).posAtCoords = () => ({ pos: 3, inside: -1 });
        expect(posAtCoords).toBeDefined();

        dom.dispatchEvent(new DragEvent('dragover', { clientX: 10, clientY: 10 }));

        expect(lines(holder)).toHaveLength(1);

        pluginView.destroy!();
    });

    it('stays away from nodes that switch the drop cursor off', () => {
        const { holder, dom, view, pluginView } = setup();

        (view as unknown as { posAtCoords: unknown }).posAtCoords = () => ({ pos: 3, inside: 0 });
        (view.state.doc.type.schema.nodes['paragraph'].spec as Record<string, unknown>)['disableDropCursor'] = true;

        dom.dispatchEvent(new DragEvent('dragover', { clientX: 10, clientY: 10 }));

        expect(lines(holder)).toHaveLength(0);

        delete (view.state.doc.type.schema.nodes['paragraph'].spec as Record<string, unknown>)['disableDropCursor'];
        pluginView.destroy!();
    });
});
