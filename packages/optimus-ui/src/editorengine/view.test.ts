import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { Decoration, DecorationSet } from './decorations';
import { Fragment } from './model';
import type { Node } from './model';
import { Schema } from './schema';
import { EditorState, NodeSelection, Plugin, TextSelection } from './state';
import type { EditorProps } from './state';
import { EditorView } from './view';
import type { DirectEditorProps, NodeViewConstructor } from './view';

const schema = new Schema({
    nodes: {
        doc: { content: 'block+' },
        paragraph: { content: 'inline*', group: 'block', toDOM: () => ['p', 0], parseDOM: [{ tag: 'p' }] },
        heading: { content: 'inline*', group: 'block', attrs: { level: { default: 1 } }, toDOM: (node) => [`h${node.attrs['level']}`, 0], parseDOM: [1, 2, 3].map((level) => ({ tag: `h${level}`, attrs: { level } })) },
        codeBlock: { content: 'text*', group: 'block', code: true, marks: '', toDOM: () => ['pre', ['code', 0]], parseDOM: [{ tag: 'pre', preserveWhitespace: 'full' as const }] },
        blockquote: { content: 'block+', group: 'block', toDOM: () => ['blockquote', 0], parseDOM: [{ tag: 'blockquote' }] },
        bulletList: { content: 'listItem+', group: 'block', toDOM: () => ['ul', 0], parseDOM: [{ tag: 'ul' }] },
        listItem: { content: 'paragraph block*', toDOM: () => ['li', 0], parseDOM: [{ tag: 'li' }] },
        horizontalRule: { group: 'block', toDOM: () => ['hr'], parseDOM: [{ tag: 'hr' }] },
        hardBreak: { inline: true, group: 'inline', selectable: false, toDOM: () => ['br'], parseDOM: [{ tag: 'br' }] },
        image: {
            inline: true,
            group: 'inline',
            atom: true,
            draggable: true,
            attrs: { src: { default: '' } },
            toDOM: (node) => ['img', { src: node.attrs['src'], width: '10', height: '10' }],
            parseDOM: [{ tag: 'img[src]', getAttrs: (dom: HTMLElement) => ({ src: dom.getAttribute('src') }) }]
        },
        text: { group: 'inline' }
    },
    marks: {
        bold: { toDOM: () => ['strong', 0], parseDOM: [{ tag: 'strong' }, { tag: 'b' }] },
        italic: { toDOM: () => ['em', 0], parseDOM: [{ tag: 'em' }, { tag: 'i' }] }
    }
});

const n = schema.nodes;
const bold = schema.marks['bold'];
const italic = schema.marks['italic'];

type Content = string | Node;

const inline = (content: readonly Content[]): Node[] => content.map((child) => (typeof child === 'string' ? schema.text(child) : child));
const doc = (...blocks: Node[]): Node => n['doc'].create(null, blocks);
const p = (...content: Content[]): Node => n['paragraph'].create(null, inline(content));
const h = (level: number, ...content: Content[]): Node => n['heading'].create({ level }, inline(content));
const bq = (...blocks: Node[]): Node => n['blockquote'].create(null, blocks);
const ul = (...items: Node[]): Node => n['bulletList'].create(null, items);
const li = (...blocks: Node[]): Node => n['listItem'].create(null, blocks);
const hr = (): Node => n['horizontalRule'].create();
const br = (): Node => n['hardBreak'].create();
const img = (src = 'a.png'): Node => n['image'].create({ src });
const code = (text: string): Node => n['codeBlock'].create(null, text ? schema.text(text) : null);
const b = (text: string): Node => schema.text(text, [bold.create()]);
const i = (text: string): Node => schema.text(text, [italic.create()]);
const boldItalic = (text: string): Node => schema.text(text, [bold.create(), italic.create()]);

const views: EditorView[] = [];
const hosts: HTMLElement[] = [];

function mount(content: Node, extra: Partial<Omit<DirectEditorProps, 'plugins' | 'state'>> & { plugins?: Plugin[]; selection?: TextSelection } = {}): EditorView {
    const host = document.createElement('div');

    // Hit testing uses viewport coordinates even if an earlier fixture left the document scrolled.
    host.style.cssText = 'position: fixed; top: 0; left: 0; z-index: 10000; width: 400px; font: 16px/24px sans-serif';
    document.body.appendChild(host);
    hosts.push(host);

    const { plugins, selection, ...props } = extra;
    const state = EditorState.create({ doc: content, plugins: plugins || [], selection });
    const view = new EditorView(host, { state, ...props });

    views.push(view);

    return view;
}

afterEach(() => {
    for (const view of views.splice(0)) view.destroy();

    for (const host of hosts.splice(0)) host.remove();
});

const html = (view: EditorView): string => view.dom.innerHTML;
const textSel = (view: EditorView, from: number, to = from): void => view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, from, to)));
const tick = (ms = 30): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function beforeInput(view: EditorView, inputType: string, data: string | null = null, init: InputEventInit = {}): InputEvent {
    const event = new InputEvent('beforeinput', { inputType, data, cancelable: true, bubbles: true, ...init });

    view.dom.dispatchEvent(event);

    return event;
}

function clipboard(type: 'copy' | 'cut' | 'paste', data: Record<string, string> = {}): { event: ClipboardEvent; transfer: DataTransfer } {
    const transfer = new DataTransfer();

    for (const [key, value] of Object.entries(data)) transfer.setData(key, value);

    return { event: new ClipboardEvent(type, { clipboardData: transfer, cancelable: true, bubbles: true }), transfer };
}

/** Every position of the document where a caret or node boundary can sit. */
function allPositions(view: EditorView): number[] {
    return Array.from({ length: view.state.doc.content.size + 1 }, (_, pos) => pos);
}

describe('EditorView rendering', () => {
    it('renders the document through toDOM and marks wrappers', () => {
        const view = mount(doc(h(2, 'Title'), p('plain ', b('bold '), boldItalic('both'), i(' it')), hr()));

        expect(view.dom.getAttribute('contenteditable')).toBe('true');
        expect(html(view)).toBe('<h2>Title</h2><p>plain <strong>bold <em>both</em></strong><em> it</em></p><hr contenteditable="false">');
    });

    it('keeps an empty textblock caret-able with a trailing break', () => {
        const view = mount(doc(p(), p('a', br()), p('b')));
        const paragraphs = view.dom.querySelectorAll('p');

        expect(paragraphs[0].querySelectorAll('br.p-editor-trailing-break')).toHaveLength(1);
        expect(paragraphs[1].querySelectorAll('br')).toHaveLength(2);
        expect(paragraphs[1].lastElementChild!.classList.contains('p-editor-trailing-break')).toBe(true);
        expect(paragraphs[2].querySelector('br')).toBeNull();
    });

    it('renders atoms as non-editable and renders widgets-free positions', () => {
        const view = mount(doc(p('a', img(), 'b')));
        const image = view.dom.querySelector('img')!;

        expect(image.getAttribute('contenteditable')).toBe('false');
        expect(image.draggable).toBe(true);
    });

    it('reuses the DOM of unchanged blocks and patches the changed one in place', () => {
        const view = mount(doc(p('one'), p('two'), p('three')));
        const [first, second, third] = Array.from(view.dom.children);
        const secondText = second.firstChild;

        view.dispatch(view.state.tr.insertText('X', 7));

        expect(html(view)).toBe('<p>one</p><p>tXwo</p><p>three</p>');

        const after = Array.from(view.dom.children);

        expect(after[0]).toBe(first);
        expect(after[1]).toBe(second);
        expect(after[2]).toBe(third);
        expect(after[1].firstChild).toBe(secondText);
    });

    it('keeps unchanged blocks when a block is inserted or removed in the middle', () => {
        const view = mount(doc(p('a'), p('b'), p('c')));
        const [first, , last] = Array.from(view.dom.children);

        view.dispatch(view.state.tr.insert(3, p('new')));

        expect(view.dom.children).toHaveLength(4);
        expect(view.dom.children[0]).toBe(first);
        expect(view.dom.children[3]).toBe(last);

        view.dispatch(view.state.tr.delete(3, 8));

        expect(html(view)).toBe('<p>a</p><p>b</p><p>c</p>');
        expect(view.dom.children[0]).toBe(first);
        expect(view.dom.children[2]).toBe(last);
    });

    it('patches marks in place when text gets bold', () => {
        const view = mount(doc(p('hello world')));

        view.dispatch(view.state.tr.addMark(7, 12, bold.create()));

        expect(html(view)).toBe('<p>hello <strong>world</strong></p>');

        view.dispatch(view.state.tr.removeMark(1, 12, bold));

        expect(html(view)).toBe('<p>hello world</p>');
    });

    it('renders nested lists and quotes', () => {
        const view = mount(doc(ul(li(p('a'), ul(li(p('b')))), li(p('c'))), bq(p('q'))));

        expect(html(view)).toBe('<ul><li><p>a</p><ul><li><p>b</p></li></ul></li><li><p>c</p></li></ul><blockquote><p>q</p></blockquote>');
    });

    it('applies attributes and editable, and merges the class', () => {
        const view = mount(doc(p('a')), { attributes: { class: 'one two', 'data-x': '1' }, editable: () => false });

        expect(view.editable).toBe(false);
        expect(view.dom.getAttribute('contenteditable')).toBe('false');
        expect(view.dom.classList.contains('one')).toBe(true);
        expect(view.dom.getAttribute('data-x')).toBe('1');

        view.setProps({ editable: () => true, attributes: { class: 'three' } });

        expect(view.editable).toBe(true);
        expect(view.dom.classList.contains('one')).toBe(false);
        expect(view.dom.classList.contains('three')).toBe(true);
        expect(view.dom.hasAttribute('data-x')).toBe(false);
    });

    it('keeps the current state when props are set after the state was updated', () => {
        const view = mount(doc(p('a')));

        view.updateState(view.state.apply(view.state.tr.insertText('b', 2)));
        view.setProps({ attributes: { class: 'x' } });

        expect(view.state.doc.textContent).toBe('ab');
        expect(view.dom.textContent).toBe('ab');
    });

    it('someProp checks the direct props before the plugins, binding plugins as this', () => {
        const seen: string[] = [];
        const plugin = new Plugin({
            props: {
                handleClick(this: Plugin) {
                    seen.push('plugin:' + (this instanceof Plugin));

                    return false;
                }
            }
        });
        const view = mount(doc(p('a')), {
            plugins: [plugin],
            handleClick: () => {
                seen.push('direct');

                return false;
            }
        });

        expect(view.someProp('handleClick', (f) => f(view, 0, new MouseEvent('click')))).toBeUndefined();
        expect(seen).toEqual(['direct', 'plugin:true']);
    });
});

describe('EditorView positions', () => {
    const cases: Array<[string, Node]> = [
        ['empty paragraphs', doc(p(), p(), p('x'))],
        ['marks', doc(p('plain ', b('bold '), boldItalic('both'), i(' it'), ' tail'))],
        ['hard breaks', doc(p('a', br(), 'b', br()), p(br()))],
        ['inline atoms', doc(p(img(), 'a', img(), img(), 'b', img()))],
        ['leaf blocks', doc(p('a'), hr(), p('b'), hr(), hr())],
        ['nested lists', doc(ul(li(p('a'), ul(li(p('b')), li(p('c')))), li(p('d'))), bq(p('q'), bq(p('r'))))],
        ['mixed', doc(h(1, 'Head'), p(b('x'), img(), br(), i('y')), bq(p()), code('a\nb'))]
    ];

    for (const [name, content] of cases) {
        it(`round trips every position: ${name}`, () => {
            const view = mount(content);

            for (const pos of allPositions(view)) {
                for (const side of [-1, 1]) {
                    const { node, offset } = view.domAtPos(pos, side);

                    expect(view.dom.contains(node), `pos ${pos} side ${side} inside the editor`).toBe(true);
                    expect(view.posAtDOM(node, offset, side), `pos ${pos} side ${side} -> ${node.nodeName}@${offset}`).toBe(pos);
                }
            }
        });
    }

    it('writes every caret position to the DOM and reads the same position back', () => {
        const view = mount(doc(h(1, 'Head'), p(b('x'), img(), br(), i('y'), ' tail'), bq(p(), p('quoted ', boldItalic('text'))), ul(li(p('a', img()), ul(li(p('deep')))))));

        view.focus();

        let checked = 0;

        for (const pos of allPositions(view)) {
            if (!view.state.doc.resolve(pos).parent.inlineContent) continue;

            textSel(view, pos);

            const sel = window.getSelection()!;

            expect(view.posAtDOM(sel.anchorNode!, sel.anchorOffset, 1), `pos ${pos}`).toBe(pos);
            expect(view.state.selection.head).toBe(pos);
            checked++;
        }

        expect(checked).toBeGreaterThan(30);
    });

    it('maps text offsets precisely inside marks', () => {
        const view = mount(doc(p('ab', b('cd'), 'ef')));
        const text = view.dom.querySelector('strong')!.firstChild!;

        expect(view.posAtDOM(text, 0)).toBe(3);
        expect(view.posAtDOM(text, 1)).toBe(4);
        expect(view.posAtDOM(text, 2)).toBe(5);
        expect(view.posAtDOM(view.dom.querySelector('strong')!, 1)).toBe(5);
        expect(view.posAtDOM(view.dom.querySelector('p')!, 3)).toBe(7);
        expect(view.posAtDOM(view.dom, 1)).toBe(8);
        expect(view.posAtDOM(document.body, 0)).toBe(-1);
    });

    it('finds the DOM of nodes by position', () => {
        const view = mount(doc(p('a'), ul(li(p('b'))), p('c', img())));

        expect(view.nodeDOM(0)).toBe(view.dom.children[0]);
        expect(view.nodeDOM(3)).toBe(view.dom.children[1]);
        expect(view.nodeDOM(4)).toBe(view.dom.querySelector('li'));
        expect(view.nodeDOM(5)).toBe(view.dom.querySelector('li p'));
        expect(view.nodeDOM(view.state.doc.content.size - 2)).toBe(view.dom.querySelector('img'));
        expect(view.nodeDOM(1)).toBe(view.dom.querySelector('p')!.firstChild);
    });

    it('places a caret before and after an inline atom and a hard break', () => {
        const view = mount(doc(p('a', img(), 'b', br())));
        const paragraph = view.dom.querySelector('p')!;

        expect(view.domAtPos(2, -1)).toEqual({ node: paragraph.firstChild, offset: 1 });
        expect(view.domAtPos(3, 1)).toEqual({ node: paragraph.childNodes[2], offset: 0 });
        expect(view.domAtPos(5, 1)).toEqual({ node: paragraph, offset: 4 });
    });

    it('computes coordinates and positions from coordinates', () => {
        const view = mount(doc(p('hello world'), p('second')));
        const rect = view.coordsAtPos(3);
        const box = view.dom.getBoundingClientRect();

        expect(rect.top).toBeGreaterThanOrEqual(box.top - 1);
        expect(rect.bottom).toBeGreaterThan(rect.top);
        expect(rect.left).toBeGreaterThan(box.left);

        const found = view.posAtCoords({ left: rect.left + 1, top: (rect.top + rect.bottom) / 2 })!;

        expect(found.pos).toBe(3);
        expect(found.inside).toBeGreaterThanOrEqual(0);

        const empty = mount(doc(p(), p('x')));
        const caret = empty.coordsAtPos(1);

        expect(caret.bottom).toBeGreaterThan(caret.top);
        expect(view.posAtCoords({ left: -50, top: -50 })).toBeNull();
    });

    it('answers endOfTextblock for horizontal and vertical directions', () => {
        const view = mount(doc(p('first line'), p('x '.repeat(120))));

        textSel(view, 1);

        expect(view.endOfTextblock('backward')).toBe(true);
        expect(view.endOfTextblock('forward')).toBe(false);
        expect(view.endOfTextblock('up')).toBe(true);

        textSel(view, 11);

        expect(view.endOfTextblock('forward')).toBe(true);
        expect(view.endOfTextblock('down')).toBe(true);

        textSel(view, 14);

        expect(view.endOfTextblock('up')).toBe(true);
        expect(view.endOfTextblock('down')).toBe(false);

        textSel(view, view.state.doc.content.size - 3);

        expect(view.endOfTextblock('down')).toBe(true);
        expect(view.endOfTextblock('up')).toBe(false);
    });
});

describe('EditorView selection', () => {
    it('writes a text selection to the DOM when focused', () => {
        const view = mount(doc(p('hello'), p('world')));

        view.focus();
        textSel(view, 3, 9);

        const sel = window.getSelection()!;

        expect(sel.anchorNode).toBe(view.dom.children[0].firstChild);
        expect(sel.anchorOffset).toBe(2);
        expect(sel.focusNode).toBe(view.dom.children[1].firstChild);
        expect(sel.focusOffset).toBe(1);
    });

    it('writes backwards selections and carets in empty blocks', () => {
        const view = mount(doc(p('hello'), p()));

        view.focus();
        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 4, 2)));

        const sel = window.getSelection()!;

        expect(sel.anchorOffset).toBe(3);
        expect(sel.focusOffset).toBe(1);

        textSel(view, 8);

        expect(sel.anchorNode).toBe(view.dom.children[1]);
        expect(sel.anchorOffset).toBe(0);
    });

    it('does not touch the DOM selection when the editor is not focused', () => {
        const view = mount(doc(p('hello')));

        window.getSelection()!.removeAllRanges();
        textSel(view, 3);

        expect(window.getSelection()!.rangeCount).toBe(0);

        view.updateSelection();

        expect(window.getSelection()!.anchorOffset).toBe(2);
    });

    it('reads the DOM selection into the state', async () => {
        const view = mount(doc(p('hello'), p('there')));

        view.focus();

        const second = view.dom.children[1].firstChild!;

        window.getSelection()!.setBaseAndExtent(view.dom.children[0].firstChild!, 1, second, 3);
        await tick();

        expect(view.state.selection.anchor).toBe(2);
        expect(view.state.selection.head).toBe(11);

        window.getSelection()!.collapse(second, 0);
        await tick();

        expect(view.state.selection.empty).toBe(true);
        expect(view.state.selection.head).toBe(8);
    });

    it('selects a node, marks it and clears the mark afterwards', () => {
        const view = mount(doc(p('a'), hr(), p('b')));

        view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 3)));

        expect(view.dom.querySelector('hr')!.classList.contains('ProseMirror-selectednode')).toBe(true);

        textSel(view, 1);

        expect(view.dom.querySelector('hr')!.classList.contains('ProseMirror-selectednode')).toBe(false);
    });

    it('keeps the selected mark across re-renders', () => {
        const view = mount(doc(p('a'), hr(), p('b')));

        view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 3)));
        const tr = view.state.tr.insertText('z', 2);

        view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, 4)));

        expect(view.dom.querySelector('hr')!.classList.contains('ProseMirror-selectednode')).toBe(true);
    });

    it('parks the DOM selection for selections the browser does not draw', () => {
        class Hidden extends TextSelection {
            override get visible(): boolean {
                return false;
            }
        }

        const view = mount(doc(p('hello')));

        view.focus();
        view.dispatch(view.state.tr.setSelection(new Hidden(view.state.doc.resolve(2), view.state.doc.resolve(4))));

        const sel = window.getSelection()!;

        expect(sel.isCollapsed).toBe(true);
        expect(view.dom.contains(sel.anchorNode)).toBe(true);
        expect(document.activeElement).toBe(view.dom);
    });

    it('selects an atom with a mousedown and keeps it after mouseup', () => {
        const view = mount(doc(p('a', img(), 'b')));
        const image = view.dom.querySelector('img')!;
        const metas: unknown[] = [];

        view.setProps({
            dispatchTransaction(tr) {
                metas.push(tr.getMeta('pointer'));
                view.updateState(view.state.apply(tr));
            }
        });

        image.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, detail: 1 }));

        expect(view.state.selection instanceof NodeSelection).toBe(true);
        expect(view.state.selection.from).toBe(2);
        expect(metas).toContain(true);

        image.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));

        expect(view.state.selection instanceof NodeSelection).toBe(true);
    });

    it('selects a whole textblock on a triple click', () => {
        const view = mount(doc(p('first one'), p('second')));
        const rect = view.coordsAtPos(12);

        view.dom.children[1].firstChild!.parentElement!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, detail: 3, clientX: rect.left + 1, clientY: (rect.top + rect.bottom) / 2 }));

        expect(view.state.selection.from).toBe(12);
        expect(view.state.selection.to).toBe(18);
    });

    it('calls handleClickOn from the innermost node outwards, then handleClick', () => {
        const calls: string[] = [];
        const view = mount(doc(bq(p('hello'))), {
            handleClickOn: (_view, _pos, node, _nodePos, _event, direct) => {
                calls.push(`${node.type.name}:${direct}`);

                return false;
            },
            handleClick: () => {
                calls.push('click');

                return false;
            }
        });
        const rect = view.coordsAtPos(4);

        view.dom.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: rect.left + 1, clientY: (rect.top + rect.bottom) / 2 }));

        expect(calls[calls.length - 1]).toBe('click');
        expect(calls.slice(0, -1)).toEqual(['paragraph:true', 'blockquote:false']);
    });
});

describe('EditorView input', () => {
    it('types text through beforeinput and takes the selection along', () => {
        const view = mount(doc(p('ac')));

        textSel(view, 2);

        const event = beforeInput(view, 'insertText', 'b');

        expect(event.defaultPrevented).toBe(true);
        expect(view.state.doc.textContent).toBe('abc');
        expect(view.state.selection.head).toBe(3);
        expect(html(view)).toBe('<p>abc</p>');
    });

    it('replaces a range selection and honours stored marks', () => {
        const view = mount(doc(p('hello world')));

        textSel(view, 1, 6);
        beforeInput(view, 'insertText', 'X');

        expect(view.state.doc.textContent).toBe('X world');
        expect(view.state.selection.head).toBe(2);

        view.dispatch(view.state.tr.setStoredMarks([bold.create()]));
        beforeInput(view, 'insertText', 'Y');

        expect(html(view)).toBe('<p>X<strong>Y</strong> world</p>');
    });

    it('lets handleTextInput take over and hands it a default transaction', () => {
        const calls: Array<[number, number, string]> = [];
        const view = mount(doc(p('ab')), {
            handleTextInput: (v, from, to, text, deflt) => {
                calls.push([from, to, text]);

                if (text === '*') {
                    v.dispatch(deflt().insertText('!', 3));

                    return true;
                }

                return false;
            }
        });

        textSel(view, 2);
        beforeInput(view, 'insertText', 'x');
        beforeInput(view, 'insertText', '*');

        expect(calls).toEqual([
            [2, 2, 'x'],
            [3, 3, '*']
        ]);
        expect(view.state.doc.textContent).toBe('ax!*b');
    });

    it('deletes characters, graphemes and words, and ignores block boundaries', () => {
        const view = mount(doc(p('hello brave world'), p('x')));

        textSel(view, 18);
        beforeInput(view, 'deleteContentBackward');

        expect(view.state.doc.child(0).textContent).toBe('hello brave worl');

        beforeInput(view, 'deleteWordBackward');

        expect(view.state.doc.child(0).textContent).toBe('hello brave ');

        textSel(view, 1);
        beforeInput(view, 'deleteContentForward');
        beforeInput(view, 'deleteWordForward');

        expect(view.state.doc.child(0).textContent).toBe(' brave ');

        textSel(view, 1);
        beforeInput(view, 'deleteContentBackward');

        expect(view.state.doc.child(0).textContent).toBe(' brave ');

        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 2, 4)));
        beforeInput(view, 'deleteContentBackward');

        expect(view.state.doc.child(0).textContent).toBe(' ave ');
    });

    it('deletes a surrogate pair and an inline atom as one unit', () => {
        const view = mount(doc(p('a\u{1F600}', img(), 'b')));

        textSel(view, 5);
        beforeInput(view, 'deleteContentBackward');

        expect(view.state.doc.child(0).childCount).toBe(1);
        expect(view.state.doc.textContent).toBe('a\u{1F600}b');

        textSel(view, 4);
        beforeInput(view, 'deleteContentBackward');

        expect(view.state.doc.child(0).textContent).toBe('ab');
    });

    it('splits a block on insertParagraph and inserts a hard break', () => {
        const view = mount(doc(p('abcd')));

        textSel(view, 3);
        beforeInput(view, 'insertParagraph');

        expect(html(view)).toBe('<p>ab</p><p>cd</p>');
        expect(view.state.selection.head).toBe(5);

        beforeInput(view, 'insertLineBreak');

        expect(html(view)).toBe('<p>ab</p><p><br>cd</p>');
    });

    it('replaces text for insertReplacementText from the target range', () => {
        const view = mount(doc(p('helo world')));
        const text = view.dom.querySelector('p')!.firstChild!;
        const range = document.createRange();

        range.setStart(text, 0);
        range.setEnd(text, 4);
        textSel(view, 1);

        const transfer = new DataTransfer();

        transfer.setData('text/plain', 'hello');

        const event = new InputEvent('beforeinput', { inputType: 'insertReplacementText', dataTransfer: transfer, cancelable: true, bubbles: true });

        event.getTargetRanges = () => [range as unknown as StaticRange];
        view.dom.dispatchEvent(event);

        expect(view.state.doc.textContent).toBe('hello world');
    });

    it('prevents history and formatting input types and leaves composition alone', () => {
        const view = mount(doc(p('a')));

        expect(beforeInput(view, 'historyUndo').defaultPrevented).toBe(true);
        expect(beforeInput(view, 'formatBold').defaultPrevented).toBe(true);
        expect(beforeInput(view, 'insertFromPaste').defaultPrevented).toBe(true);
        expect(beforeInput(view, 'insertCompositionText', 'x', { isComposing: true }).defaultPrevented).toBe(false);
    });

    it('runs handleKeyDown and stops the default when it handles the key', () => {
        const keys: string[] = [];
        const view = mount(doc(p('a')), {
            handleKeyDown: (_view, event) => {
                keys.push(event.key);

                return event.key === 'Enter';
            }
        });
        const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, bubbles: true });
        const other = new KeyboardEvent('keydown', { key: 'a', cancelable: true, bubbles: true });

        view.dom.dispatchEvent(enter);
        view.dom.dispatchEvent(other);

        expect(keys).toEqual(['Enter', 'a']);
        expect(enter.defaultPrevented).toBe(true);
        expect(other.defaultPrevented).toBe(false);
    });

    it('lets handleDOMEvents take over before the built-in handling', () => {
        const view = mount(doc(p('ab')), { handleDOMEvents: { beforeinput: () => true } });

        textSel(view, 2);
        beforeInput(view, 'insertText', 'x');

        expect(view.state.doc.textContent).toBe('ab');
    });

    it('ignores events from form controls inside the editor', () => {
        const view = mount(doc(p('ab')), { handleKeyDown: () => true });
        const input = document.createElement('input');

        view.dom.appendChild(input);

        const event = new KeyboardEvent('keydown', { key: 'a', cancelable: true, bubbles: true });

        input.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(false);
    });

    it('does not handle input on a read-only editor', () => {
        const view = mount(doc(p('ab')), { editable: () => false });

        textSel(view, 2);
        beforeInput(view, 'insertText', 'x');

        expect(view.state.doc.textContent).toBe('ab');
    });
});

describe('EditorView with the real keyboard and mouse', () => {
    it('types, deletes, splits and moves the caret', async () => {
        const view = mount(doc(p('ab')));

        view.focus();
        textSel(view, 3);

        await userEvent.keyboard('XY');

        expect(view.state.doc.textContent).toBe('abXY');

        await userEvent.keyboard('{Backspace}');

        expect(view.state.doc.textContent).toBe('abX');

        await userEvent.keyboard('{Enter}');

        expect(view.state.doc.childCount).toBe(2);

        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');

        expect(view.state.selection.head).toBe(3);

        await userEvent.keyboard('{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}');

        expect(view.state.selection.anchor).toBe(3);
        expect(view.state.selection.head).toBe(1);
        expect(view.state.selection.empty).toBe(false);
    });

    it('puts the caret where the mouse clicks and selects a word on a double click', async () => {
        const view = mount(doc(p('alpha beta gamma')));

        await userEvent.click(view.dom.querySelector('p')!);

        expect(view.hasFocus()).toBe(true);
        expect(view.state.selection.empty).toBe(true);

        await userEvent.dblClick(view.dom.querySelector('p')!);
        await tick();

        expect(view.state.selection.empty).toBe(false);
        expect(view.state.doc.textBetween(view.state.selection.from, view.state.selection.to).trim()).toMatch(/^(alpha|beta|gamma)$/);
    });

    it('selects an image on a real click and leaves the node selection on the next one', async () => {
        const view = mount(doc(p('a', img(), 'b')));

        await userEvent.click(view.dom.querySelector('img')!);

        expect(view.state.selection instanceof NodeSelection).toBe(true);
        expect(view.dom.querySelector('img')!.classList.contains('ProseMirror-selectednode')).toBe(true);

        await userEvent.keyboard('{Backspace}');

        expect(view.state.doc.textContent).toBe('ab');
    });

    it('feeds real typing through handleTextInput', async () => {
        const typed: string[] = [];
        const view = mount(doc(p()), {
            handleTextInput: (_view, _from, _to, text) => {
                typed.push(text);

                return false;
            }
        });

        view.focus();
        await userEvent.keyboard('hi');

        expect(typed).toEqual(['h', 'i']);
        expect(view.state.doc.textContent).toBe('hi');
    });
});

describe('EditorView composition and DOM read-back', () => {
    it('reads a composed text change back into the state', () => {
        const view = mount(doc(p('ab'), p('cd')));
        const text = view.dom.children[0].firstChild as Text;

        textSel(view, 3);
        view.focus();
        view.dom.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));

        expect(view.composing).toBe(true);

        text.nodeValue = 'abé';
        window.getSelection()!.collapse(text, 3);
        view.dom.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'é' }));

        expect(view.composing).toBe(false);
        expect(view.state.doc.child(0).textContent).toBe('abé');
        expect(view.state.doc.child(1).textContent).toBe('cd');
        expect(view.state.selection.head).toBe(4);
        expect(html(view)).toBe('<p>abé</p><p>cd</p>');
    });

    it('does not re-render the composing block while composing', () => {
        const view = mount(doc(p('ab'), p('cd')));
        const paragraph = view.dom.children[0];
        const text = paragraph.firstChild as Text;

        textSel(view, 3);
        view.focus();
        view.dom.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
        text.nodeValue = 'abx';
        view.dispatch(view.state.tr.insertText('!', 6));

        expect(view.dom.children[0]).toBe(paragraph);
        expect(paragraph.firstChild).toBe(text);
        expect(text.nodeValue).toBe('abx');
        expect(view.dom.children[1].textContent).toBe('c!d');
    });

    it('reads marks written by the browser', () => {
        const view = mount(doc(p('ab')));
        const paragraph = view.dom.querySelector('p')!;

        view.dom.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
        paragraph.innerHTML = 'a<b>X</b>b';
        view.dom.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));

        expect(view.state.doc.child(0).childCount).toBe(3);
        expect(view.state.doc.child(0).child(1).marks[0].type.name).toBe('bold');
        expect(html(view)).toBe('<p>a<strong>X</strong>b</p>');
    });

    it('repairs unexpected DOM mutations through the observer', async () => {
        const view = mount(doc(p('abc'), p('def')));
        const second = view.dom.children[1];

        (second.firstChild as Text).nodeValue = 'dXef';
        await tick();

        expect(view.state.doc.child(1).textContent).toBe('dXef');

        view.dom.children[0].appendChild(document.createElement('span'));
        await tick();

        expect(html(view)).toBe('<p>abc</p><p>dXef</p>');
    });

    it('re-renders from the state when the browser breaks the structure', async () => {
        const view = mount(doc(p('abc'), p('def')));

        view.dom.appendChild(document.createElement('div'));
        await tick();

        expect(html(view)).toBe('<p>abc</p><p>def</p>');
    });

    it('reads a changed DOM on a plain input event', () => {
        const view = mount(doc(p('abc')));

        (view.dom.querySelector('p')!.firstChild as Text).nodeValue = 'abcd';
        view.dom.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'd' }));

        expect(view.state.doc.textContent).toBe('abcd');
    });
});

describe('EditorView clipboard', () => {
    it('copies the selection as HTML and text with the open depths', () => {
        const view = mount(doc(p('hello ', b('big'), ' world'), p('second')));

        textSel(view, 4, 12);

        const { event, transfer } = clipboard('copy');

        view.dom.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
        expect(transfer.getData('text/plain')).toBe('lo big w');
        expect(transfer.getData('text/html')).toBe('<p data-p-slice="1 1">lo <strong>big</strong> w</p>');
    });

    it('uses clipboardTextSerializer and cuts the selection', () => {
        const view = mount(doc(p('hello')), { clipboardTextSerializer: () => 'custom' });

        textSel(view, 2, 4);

        const { event, transfer } = clipboard('cut');

        view.dom.dispatchEvent(event);

        expect(transfer.getData('text/plain')).toBe('custom');
        expect(view.state.doc.textContent).toBe('hlo');
    });

    it('copies a node selection', () => {
        const view = mount(doc(p('a'), hr()));

        view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 3)));

        const { event, transfer } = clipboard('copy');

        view.dom.dispatchEvent(event);

        expect(transfer.getData('text/html')).toContain('<hr');
    });

    it('pastes HTML into the selection', () => {
        const view = mount(doc(p('ab')));

        textSel(view, 2);

        const { event } = clipboard('paste', { 'text/html': '<p>X<strong>Y</strong></p>', 'text/plain': 'XY' });

        view.dom.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
        expect(html(view)).toBe('<p>aX<strong>Y</strong>b</p>');
        expect(view.state.selection.head).toBe(4);
    });

    it('restores the open depths of a slice that came from the editor', () => {
        const opens: number[][] = [];
        const view = mount(doc(p('one'), p('two')), {
            handlePaste: (_view, _event, slice) => {
                opens.push([slice.openStart, slice.openEnd]);

                return true;
            }
        });

        textSel(view, 6, 6);
        view.dom.dispatchEvent(clipboard('paste', { 'text/html': '<p data-p-slice="0 0">pasted</p>' }).event);
        view.dom.dispatchEvent(clipboard('paste', { 'text/html': '<p>pasted</p>' }).event);

        expect(opens).toEqual([
            [0, 0],
            [1, 1]
        ]);
    });

    it('turns plain text into paragraphs and hard breaks', () => {
        const view = mount(doc(p()));

        textSel(view, 1);
        view.dom.dispatchEvent(clipboard('paste', { 'text/plain': 'one\ntwo\n\nthree' }).event);

        expect(html(view)).toBe('<p>one<br>two</p><p>three</p>');
    });

    it('pastes only text into a code block', () => {
        const view = mount(doc(code('')));

        textSel(view, 1);
        view.dom.dispatchEvent(clipboard('paste', { 'text/html': '<p><strong>a</strong></p><p>b</p>', 'text/plain': 'a\nb' }).event);

        expect(view.state.doc.child(0).type.name).toBe('codeBlock');
        expect(view.state.doc.textContent).toBe('a\nb');
    });

    it('runs transformPastedHTML, transformPasted and handlePaste in order', () => {
        const seen: string[] = [];
        const view = mount(doc(p()), {
            transformPastedHTML: (value) => value.replace('foo', 'bar'),
            transformPasted: (slice) => {
                seen.push('transformPasted');

                return slice;
            },
            handlePaste: (_view, _event, slice) => {
                seen.push('handlePaste:' + slice.content.textBetween(0, slice.content.size));

                return true;
            }
        });

        textSel(view, 1);
        view.dom.dispatchEvent(clipboard('paste', { 'text/html': '<p>foo</p>' }).event);

        expect(seen).toEqual(['transformPasted', 'handlePaste:bar']);
        expect(view.state.doc.textContent).toBe('');
    });

    it('hands file-only pastes to handlePaste and otherwise ignores them', () => {
        const slices: number[] = [];
        const view = mount(doc(p('a')), {
            handlePaste: (_view, _event, slice) => {
                slices.push(slice.size);

                return false;
            }
        });
        const { event, transfer } = clipboard('paste');

        transfer.items.add(new File(['x'], 'a.png', { type: 'image/png' }));
        textSel(view, 2);
        view.dom.dispatchEvent(event);

        expect(slices).toEqual([0]);
        expect(view.state.doc.textContent).toBe('a');
    });

    it('marks the transaction of a paste', () => {
        const metas: unknown[] = [];
        const view = mount(doc(p('a')), {
            dispatchTransaction(tr) {
                metas.push([tr.getMeta('paste'), tr.getMeta('uiEvent')]);
                view.updateState(view.state.apply(tr));
            }
        });

        textSel(view, 2);
        view.dom.dispatchEvent(clipboard('paste', { 'text/plain': 'z' }).event);

        expect(metas[metas.length - 1]).toEqual([true, 'paste']);
    });
});

describe('EditorView drag and drop', () => {
    it('starts a drag from the selection and clears it on dragend', () => {
        const view = mount(doc(p('hello world')));

        textSel(view, 1, 6);

        const rect = view.coordsAtPos(3);
        const transfer = new DataTransfer();

        view.dom.querySelector('p')!.firstChild!.parentElement!.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: transfer, clientX: rect.left + 1, clientY: (rect.top + rect.bottom) / 2 }));

        expect(view.dragging?.slice.content.textBetween(0, view.dragging.slice.content.size)).toBe('hello');
        expect(transfer.getData('text/plain')).toBe('hello');

        view.dom.dispatchEvent(new DragEvent('dragend', { bubbles: true }));

        expect(view.dragging).toBeNull();
    });

    it('moves the dragged text in one transaction on drop', () => {
        const view = mount(doc(p('hello world'), p('target')));
        const transfer = new DataTransfer();
        const dispatched: number[] = [];

        view.setProps({
            dispatchTransaction(tr) {
                dispatched.push(tr.mapping.maps.length);
                view.updateState(view.state.apply(tr));
            }
        });
        textSel(view, 1, 7);

        const from = view.coordsAtPos(2);

        view.dom.children[0].dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: transfer, clientX: from.left + 1, clientY: (from.top + from.bottom) / 2 }));

        const over = new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: transfer });

        view.dom.dispatchEvent(over);

        expect(over.defaultPrevented).toBe(true);

        dispatched.length = 0;

        const target = view.coordsAtPos(view.state.doc.content.size - 1);

        view.dom.children[1].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer, clientX: target.left + 1, clientY: (target.top + target.bottom) / 2 }));

        expect(view.state.doc.child(0).textContent).toBe('world');
        expect(view.state.doc.child(1).textContent).toBe('targethello ');
        expect(dispatched).toHaveLength(1);
    });

    it('drags a draggable node by itself', () => {
        const view = mount(doc(p('a', img('x.png'), 'b')));
        const transfer = new DataTransfer();

        view.dom.querySelector('img')!.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: transfer }));

        expect(view.state.selection instanceof NodeSelection).toBe(true);
        expect(view.dragging?.slice.content.firstChild?.type.name).toBe('image');
        expect(transfer.getData('text/html')).toContain('src="x.png"');
    });

    it('lets handleDrop and handleDOMEvents.drop take over', () => {
        const dropped: boolean[] = [];
        const view = mount(doc(p('abc')), {
            handleDrop: (_view, _event, _slice, moved) => {
                dropped.push(moved);

                return true;
            }
        });
        const transfer = new DataTransfer();
        const rect = view.coordsAtPos(2);

        transfer.setData('text/plain', 'zzz');
        view.dom.children[0].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer, clientX: rect.left + 1, clientY: (rect.top + rect.bottom) / 2 }));

        expect(dropped).toEqual([false]);
        expect(view.state.doc.textContent).toBe('abc');

        const taken = mount(doc(p('abc')), { handleDOMEvents: { drop: () => true } });

        taken.dom.children[0].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer, clientX: rect.left + 1, clientY: (rect.top + rect.bottom) / 2 }));

        expect(taken.state.doc.textContent).toBe('abc');
    });

    it('drops external text at the pointer', () => {
        const view = mount(doc(p('abcd')));
        const transfer = new DataTransfer();
        const rect = view.coordsAtPos(3);

        transfer.setData('text/plain', 'ZZ');
        view.dom.children[0].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer, clientX: rect.left + 1, clientY: (rect.top + rect.bottom) / 2 }));

        expect(view.state.doc.textContent).toBe('abZZcd');
    });
});

describe('EditorView decorations', () => {
    const deco = (build: (state: EditorState) => Decoration[]): Plugin => new Plugin({ props: { decorations: (state) => DecorationSet.create(state.doc, build(state)) } });

    it('wraps and splits text for inline decorations', () => {
        const view = mount(doc(p('hello world')), { plugins: [deco(() => [Decoration.inline(3, 8, { class: 'hl', 'data-k': 'v' })])] });

        expect(html(view)).toBe('<p>he<span class="hl" data-k="v">llo w</span>orld</p>');
        expect(view.posAtDOM(view.dom.querySelector('.hl')!.firstChild!, 2)).toBe(5);
        expect(view.domAtPos(5).node.nodeType).toBe(3);

        view.dispatch(view.state.tr.insertText('Z', 1));

        expect(html(view)).toBe('<p>Zh<span class="hl" data-k="v">ello </span>world</p>');
    });

    it('applies inline decorations over marks and across blocks', () => {
        const view = mount(doc(p('ab', b('cd')), p('ef')), { plugins: [deco(() => [Decoration.inline(2, 9, { class: 'x' })])] });

        expect(html(view)).toBe('<p>a<span class="x">b</span><strong><span class="x">cd</span></strong></p><p><span class="x">ef</span></p>');
    });

    it('applies node decorations to the node DOM and removes them again', () => {
        let active = true;
        const view = mount(doc(p('a'), p('b')), { plugins: [deco(() => (active ? [Decoration.node(3, 6, { class: 'node-deco', style: 'color: red', 'data-n': '1' })] : []))] });
        const second = view.dom.children[1] as HTMLElement;

        expect(second.className).toBe('node-deco');
        expect(second.style.color).toBe('red');
        expect(second.getAttribute('data-n')).toBe('1');

        active = false;
        view.updateSelection();
        view.dispatch(view.state.tr.setMeta('x', 1));
        view.updateState(view.state);

        expect(view.dom.children[1]).toBe(second);
        expect(second.className).toBe('');
        expect(second.hasAttribute('data-n')).toBe(false);
        expect(second.style.color).toBe('');
    });

    it('renders widgets with side semantics without confusing positions', () => {
        const before = () => document.createElement('i');
        const after = () => document.createElement('u');
        const view = mount(doc(p('abcd')), { plugins: [deco(() => [Decoration.widget(3, before, { side: -1, key: 'before' }), Decoration.widget(3, after, { side: 1, key: 'after' })])] });
        const paragraph = view.dom.querySelector('p')!;

        expect(html(view)).toBe('<p>ab<i contenteditable="false" data-p-ignore=""></i><u contenteditable="false" data-p-ignore=""></u>cd</p>');
        expect(view.state.doc.textContent).toBe('abcd');

        const caret = view.domAtPos(3, -1);

        expect(caret.node).toBe(paragraph);
        expect(caret.offset).toBe(2);

        const left = view.domAtPos(3, 1);

        expect(left.node).toBe(paragraph);
        expect(view.posAtDOM(paragraph, 1)).toBe(3);
        expect(view.posAtDOM(paragraph, 3)).toBe(3);
        expect(view.posAtDOM(paragraph.querySelector('i')!, 0)).toBe(3);
        expect(view.posAtDOM(paragraph.lastChild!, 1)).toBe(4);
    });

    it('reuses widget DOM by key and rebuilds it without one', () => {
        let created = 0;
        const make = () => {
            created++;

            return document.createElement('b');
        };
        const view = mount(doc(p('abc')), { plugins: [deco(() => [Decoration.widget(2, make, { key: 'k' })])] });
        const widget = view.dom.querySelector('b');

        view.dispatch(view.state.tr.insertText('x', 4));

        expect(view.dom.querySelector('b')).toBe(widget);
        expect(created).toBe(1);
    });

    it('puts block-level widgets between blocks and calls destroy', () => {
        const destroyed: unknown[] = [];
        let on = true;
        const view = mount(doc(p('a'), p('b')), {
            plugins: [deco(() => (on ? [Decoration.widget(3, () => document.createElement('hr'), { key: 'w', destroy: (dom: globalThis.Node) => destroyed.push(dom) })] : []))]
        });

        expect(view.dom.children[1].nodeName).toBe('HR');
        expect(view.posAtDOM(view.dom, 2)).toBe(3);

        on = false;
        view.dispatch(view.state.tr.setMeta('x', 1));

        expect(view.dom.children).toHaveLength(2);
        expect(destroyed).toHaveLength(1);
    });

    it('decorates inline atoms and block children inside nested nodes', () => {
        const view = mount(doc(bq(p('a', img()))), { plugins: [deco(() => [Decoration.inline(2, 4, { class: 'i' }), Decoration.node(0, 6, { class: 'q' })])] });

        expect(view.dom.querySelector('blockquote')!.className).toBe('q');
        expect(view.dom.querySelector('img')!.className).toBe('i');
        expect(view.dom.querySelector('span.i')!.textContent).toBe('a');
    });
});

describe('EditorView node views', () => {
    it('renders a node view with a content hole and extra DOM, and keeps positions', () => {
        const log: string[] = [];
        const getPosFns: Array<() => number | undefined> = [];
        const listItem: NodeViewConstructor = (node, _view, getPos) => {
            const dom = document.createElement('li');
            const label = document.createElement('label');
            const checkbox = document.createElement('input');
            const content = document.createElement('div');

            checkbox.type = 'checkbox';
            label.contentEditable = 'false';
            label.appendChild(checkbox);
            dom.append(label, content);
            log.push(`create@${getPos()}`);
            getPosFns.push(getPos);

            return {
                dom,
                contentDOM: content,
                update: (next) => {
                    log.push('update');

                    return next.type === node.type;
                },
                destroy: () => log.push('destroy')
            };
        };
        const view = mount(doc(ul(li(p('one')), li(p('two')))), { nodeViews: { listItem } });

        expect(html(view)).toBe('<ul><li><label contenteditable="false"><input type="checkbox"></label><div><p>one</p></div></li><li><label contenteditable="false"><input type="checkbox"></label><div><p>two</p></div></li></ul>');
        const positions = getPosFns.map((getPos) => getPos());

        expect(log).toEqual(['create@undefined', 'create@undefined']);
        expect(positions).toEqual([1, 8]);

        for (const pos of allPositions(view)) {
            const { node, offset } = view.domAtPos(pos, -1);

            expect(view.posAtDOM(node, offset, -1), `pos ${pos}`).toBe(pos);
        }

        const checkbox = view.dom.querySelector('input')!;

        expect(view.posAtDOM(checkbox, 0)).toBe(2);

        view.dispatch(view.state.tr.insertText('X', 4));

        expect(log).toContain('update');
        expect(view.dom.querySelector('input')).toBe(checkbox);
        expect(view.dom.querySelector('li div p')!.textContent).toBe('oXne');

        view.dispatch(view.state.tr.delete(8, 15));

        expect(log).toContain('destroy');
        expect(view.dom.querySelectorAll('li')).toHaveLength(1);
    });

    it('rebuilds a node when the node view update returns false', () => {
        const ctor: NodeViewConstructor = (node) => {
            const dom = document.createElement('div');

            dom.textContent = node.attrs['src'];

            return { dom, update: () => false };
        };
        const view = mount(doc(p(img('a'))), { nodeViews: { image: ctor } });
        const first = view.dom.querySelector('div');

        view.dispatch(view.state.tr.replaceWith(1, 2, img('b')));

        expect(view.dom.querySelector('div')).not.toBe(first);
        expect(view.dom.querySelector('div')!.textContent).toBe('b');
    });

    it('calls selectNode and deselectNode and honours stopEvent and ignoreMutation', async () => {
        const log: string[] = [];
        const ctor: NodeViewConstructor = () => {
            const dom = document.createElement('span');

            dom.textContent = '*';

            return {
                dom,
                selectNode: () => log.push('select'),
                deselectNode: () => log.push('deselect'),
                stopEvent: (event) => event.type === 'keydown',
                ignoreMutation: () => true
            };
        };
        const keys: string[] = [];
        const view = mount(doc(p('a', img(), 'b')), { nodeViews: { image: ctor }, handleKeyDown: (_view, event) => !!keys.push(event.key) });

        view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 2)));
        textSel(view, 1);

        expect(log).toEqual(['select', 'deselect']);

        const span = view.dom.querySelector('span')!;

        span.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true, cancelable: true }));

        expect(keys).toEqual([]);

        span.textContent = 'changed';
        await tick();

        expect(view.state.doc.textContent).toBe('ab');
        expect(span.textContent).toBe('changed');
    });
});

describe('EditorView incremental rendering', () => {
    function random(seed: number): () => number {
        let state = seed;

        return () => {
            state = (state * 1664525 + 1013904223) % 4294967296;

            return state / 4294967296;
        };
    }

    const decorate = new Plugin({
        props: {
            decorations: (state) => {
                const size = state.doc.content.size;
                const list: Decoration[] = [];

                if (size > 9)
                    list.push(
                        Decoration.inline(3, Math.min(size - 1, 9), { class: 'hl' }),
                        Decoration.widget(Math.min(size - 1, 6), () => document.createElement('s'), { key: 'w', side: -1 })
                    );

                return DecorationSet.create(state.doc, list);
            }
        }
    });

    for (const seed of [1, 2, 3, 4, 5, 6]) {
        it(`matches a fresh render after random edits (seed ${seed})`, () => {
            const rnd = random(seed);
            const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
            const view = mount(doc(p('start text'), h(2, 'Heading ', b('bold')), ul(li(p('item one')), li(p('item two'))), bq(p('quote'), p())), { plugins: [decorate] });

            for (let step = 0; step < 120; step++) {
                const state = view.state;
                const size = state.doc.content.size;
                const pos = Math.floor(rnd() * (size + 1));
                const to = Math.min(size, pos + Math.floor(rnd() * 6));
                let tr = state.tr;

                try {
                    switch (pick(['text', 'text', 'delete', 'bold', 'italic', 'unbold', 'split', 'image', 'break', 'rule', 'join'])) {
                        case 'text':
                            tr.insertText(pick(['a', 'bc', ' ', 'xyz']), pos, to);
                            break;
                        case 'delete':
                            tr.delete(pos, to);
                            break;
                        case 'bold':
                            tr.addMark(pos, to, bold.create());
                            break;
                        case 'italic':
                            tr.addMark(pos, to, italic.create());
                            break;
                        case 'unbold':
                            tr.removeMark(pos, to, bold);
                            break;
                        case 'split':
                            tr.split(pos);
                            break;
                        case 'image':
                            tr.replaceRangeWith(pos, to, img(pick(['a.png', 'b.png'])));
                            break;
                        case 'break':
                            tr.replaceRangeWith(pos, to, br());
                            break;
                        case 'rule':
                            tr.replaceRangeWith(pos, pos, hr());
                            break;
                        default:
                            tr.join(pos);
                    }
                } catch {
                    tr = state.tr;
                }

                if (!tr.docChanged) continue;

                view.dispatch(tr);

                const fresh = mount(view.state.doc, { plugins: [decorate] });

                const plain = (value: string): string => value.replace(/ class="ProseMirror-selectednode"/g, '');

                expect(plain(html(view)), `seed ${seed} step ${step}`).toBe(plain(html(fresh)));

                for (const at of allPositions(view)) {
                    const { node, offset } = view.domAtPos(at, -1);

                    expect(view.posAtDOM(node, offset, -1), `seed ${seed} step ${step} pos ${at}`).toBe(at);
                }

                fresh.destroy();
            }
        });
    }
});

describe('EditorView lifecycle', () => {
    it('updates plugin views after every state and destroys them', () => {
        const log: string[] = [];
        const plugin = new Plugin({
            view: () => ({
                update: (_view, prev) => log.push(`update:${prev.doc.textContent}`),
                destroy: () => log.push('destroy')
            })
        });
        const view = mount(doc(p('a')), { plugins: [plugin] });

        view.dispatch(view.state.tr.insertText('b', 2));
        view.destroy();

        expect(log).toEqual(['update:a', 'destroy']);
    });

    it('scrolls the selection into view inside a scrollable ancestor', () => {
        const host = document.createElement('div');

        host.style.cssText = 'height: 80px; overflow: auto; width: 300px';
        document.body.appendChild(host);
        hosts.push(host);

        const blocks = Array.from({ length: 40 }, (_, index) => p(`line ${index}`));
        const view = new EditorView(host, { state: EditorState.create({ doc: doc(...blocks) }) });

        views.push(view);

        expect(host.scrollTop).toBe(0);

        const end = view.state.doc.content.size - 2;

        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, end)).scrollIntoView());

        expect(host.scrollTop).toBeGreaterThan(300);
    });

    it('focus and hasFocus work', () => {
        const view = mount(doc(p('a')));

        expect(view.hasFocus()).toBe(false);

        view.focus();

        expect(view.hasFocus()).toBe(true);
        expect(document.activeElement).toBe(view.dom);
    });

    it('works inside a shadow root', () => {
        const host = document.createElement('div');

        document.body.appendChild(host);
        hosts.push(host);

        const shadow = host.attachShadow({ mode: 'open' });
        const place = document.createElement('div');

        shadow.appendChild(place);

        const view = new EditorView(place, { state: EditorState.create({ doc: doc(p('hello')) }) });

        views.push(view);

        expect(view.root).toBe(shadow);

        view.focus();
        textSel(view, 3);

        expect(view.hasFocus()).toBe(true);
        expect(view.posAtDOM(view.dom.querySelector('p')!.firstChild!, 2)).toBe(3);
    });

    it('removes its DOM and stops reacting after destroy', () => {
        const host = document.createElement('div');

        document.body.appendChild(host);
        hosts.push(host);

        const view = new EditorView(host, { state: EditorState.create({ doc: doc(p('a')) }) });

        expect(host.children).toHaveLength(1);

        view.destroy();

        expect(host.children).toHaveLength(0);
        expect(view.isDestroyed).toBe(true);

        view.dom.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
        view.updateState(view.state);

        expect(() => view.destroy()).not.toThrow();
    });

    it('falls back to a rebuild when a node view throws, reporting once', () => {
        const errors: unknown[] = [];
        const original = console.error;

        console.error = (...args: unknown[]) => {
            errors.push(args);
        };

        try {
            let broken = false;
            const ctor: NodeViewConstructor = (node) => {
                if (broken) throw new Error('boom');

                const dom = document.createElement('span');

                dom.textContent = node.attrs['src'];

                return { dom };
            };
            const view = mount(doc(p(img('a'))), { nodeViews: { image: ctor } });

            broken = true;
            view.dispatch(view.state.tr.replaceWith(1, 2, img('b')));
            view.dispatch(view.state.tr.replaceWith(1, 2, img('c')));

            expect(errors).toHaveLength(1);
        } finally {
            console.error = original;
        }
    });

    it('accepts a mount element and reuses it as the editor DOM', () => {
        const element = document.createElement('div');

        document.body.appendChild(element);
        hosts.push(element);

        const view = new EditorView({ mount: element }, { state: EditorState.create({ doc: doc(p('x')) }) });

        views.push(view);

        expect(view.dom).toBe(element);
        expect(element.innerHTML).toBe('<p>x</p>');
    });

    it('exposes the current state in props', () => {
        const view = mount(doc(p('a')));

        view.dispatch(view.state.tr.insertText('b', 2));

        expect(view.props.state).toBe(view.state);
        expect(Fragment.empty.size).toBe(0);
    });
});

export type { EditorProps };
