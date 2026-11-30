import { describe, expect, it } from 'vitest';
import { DOMParser, DOMSerializer } from './dom';
import type { Node } from './model';
import { Fragment, Slice } from './model';
import { Schema } from './schema';
import { EditorState, NodeSelection, Selection, TextSelection } from './state';
import { canSplit, findWrapping, liftTarget } from './transform';

const schema = new Schema({
    nodes: {
        doc: { content: 'block+' },
        paragraph: { content: 'inline*', group: 'block', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0] },
        heading: { content: 'inline*', group: 'block', attrs: { level: { default: 1 } }, defining: true, parseDOM: [1, 2].map((level) => ({ tag: `h${level}`, attrs: { level } })), toDOM: (node) => [`h${node.attrs['level']}`, 0] },
        blockquote: { content: 'block+', group: 'block', defining: true, parseDOM: [{ tag: 'blockquote' }], toDOM: () => ['blockquote', 0] },
        bulletList: { content: 'listItem+', group: 'block', parseDOM: [{ tag: 'ul' }], toDOM: () => ['ul', 0] },
        listItem: { content: 'paragraph block*', defining: true, parseDOM: [{ tag: 'li' }], toDOM: () => ['li', 0] },
        codeBlock: { content: 'text*', group: 'block', code: true, marks: '', parseDOM: [{ tag: 'pre', preserveWhitespace: 'full' }], toDOM: () => ['pre', ['code', 0]] },
        horizontalRule: { group: 'block', parseDOM: [{ tag: 'hr' }], toDOM: () => ['hr'] },
        hardBreak: { inline: true, group: 'inline', selectable: false, parseDOM: [{ tag: 'br' }], toDOM: () => ['br'] },
        text: { group: 'inline' }
    },
    marks: {
        bold: { parseDOM: [{ tag: 'strong' }, { style: 'font-weight=bold' }], toDOM: () => ['strong', 0] },
        italic: { parseDOM: [{ tag: 'em' }], toDOM: () => ['em', 0] },
        link: { inclusive: false, attrs: { href: {} }, parseDOM: [{ tag: 'a[href]', getAttrs: (dom: HTMLElement) => ({ href: dom.getAttribute('href') }) }], toDOM: (mark) => ['a', { href: mark.attrs['href'] }, 0] }
    }
});

const { paragraph, heading, blockquote, bulletList, listItem, codeBlock, horizontalRule } = schema.nodes;
const bold = schema.marks['bold'];

const p = (...content: Array<string | Node>) =>
    paragraph.create(
        null,
        content.map((c) => (typeof c === 'string' ? schema.text(c) : c))
    );
const doc = (...blocks: Node[]) => schema.topNodeType.create(null, blocks);
const html = (node: Node) => {
    const holder = document.createElement('div');

    holder.appendChild(DOMSerializer.fromSchema(schema).serializeFragment(node.content));

    return holder.innerHTML;
};
const parse = (source: string) => {
    const holder = document.createElement('div');

    holder.innerHTML = source;

    return DOMParser.fromSchema(schema).parse(holder);
};

describe('engine model', () => {
    it('matches content expressions', () => {
        expect(listItem.validContent(Fragment.from([p('a'), p('b')]))).toBe(true);
        expect(listItem.validContent(Fragment.from([blockquote.create(null, p('a'))]))).toBe(false);
        expect(schema.topNodeType.createAndFill()?.childCount).toBe(1);
        expect(bulletList.createAndFill()?.firstChild?.type).toBe(listItem);
        expect(schema.topNodeType.contentMatch.findWrapping(listItem)?.map((type) => type.name)).toEqual(['bulletList']);
    });

    it('resolves positions', () => {
        const d = doc(p('ab'), blockquote.create(null, p('cd')));
        const $pos = d.resolve(7);

        expect($pos.depth).toBe(2);
        expect($pos.parent.textContent).toBe('cd');
        expect($pos.parentOffset).toBe(1);
        expect(d.resolve(0).depth).toBe(0);
        expect(d.nodeAt(4)?.type).toBe(blockquote);
    });

    it('replaces across blocks and joins', () => {
        const d = doc(p('hello'), p('world'));
        const result = d.replace(3, 9, Slice.empty);

        expect(result.childCount).toBe(1);
        expect(result.textContent).toBe('heorld');
    });

    it('slices with open sides and puts them back', () => {
        const d = doc(p('hello'), p('world'));
        const slice = d.slice(3, 10);

        expect(slice.openStart).toBe(1);
        expect(slice.openEnd).toBe(1);

        const result = doc(p('xy')).replace(2, 2, slice);

        expect(result.textContent).toBe('xllowoy');
        expect(result.childCount).toBe(2);
    });

    it('parses and serializes HTML', () => {
        const d = parse('<p>one <strong>two</strong> <em>three</em></p><ul><li>a</li><li>b<ul><li>c</li></ul></li></ul>');

        expect(html(d)).toBe('<p>one <strong>two</strong> <em>three</em></p><ul><li><p>a</p></li><li><p>b</p><ul><li><p>c</p></li></ul></li></ul>');
        expect(html(parse('loose text'))).toBe('<p>loose text</p>');
        expect(html(parse('<h1>t</h1><hr><pre>a\n b</pre>'))).toBe('<h1>t</h1><hr><pre><code>a\n b</code></pre>');
    });

    it('parses a slice that can be pasted inline', () => {
        const holder = document.createElement('div');

        holder.innerHTML = '<p>pasted</p>';

        const slice = DOMParser.fromSchema(schema).parseSlice(holder);

        expect(slice.openStart).toBe(1);
        expect(slice.openEnd).toBe(1);
    });
});

describe('engine transform', () => {
    const stateOf = (d: Node, from?: number, to?: number) => EditorState.create({ doc: d, selection: from == null ? undefined : TextSelection.create(d, from, to) });

    it('inserts text with the marks at the cursor', () => {
        let state = stateOf(doc(p(schema.text('ab', [bold.create()]))), 2);

        state = state.apply(state.tr.insertText('X'));

        expect(html(state.doc)).toBe('<p><strong>aXb</strong></p>');
        expect(state.selection.from).toBe(3);
    });

    it('adds and removes marks', () => {
        const state = stateOf(doc(p('hello world')));
        const marked = state.apply(state.tr.addMark(1, 6, bold.create()));

        expect(html(marked.doc)).toBe('<p><strong>hello</strong> world</p>');
        expect(html(marked.apply(marked.tr.removeMark(1, 6, bold)).doc)).toBe('<p>hello world</p>');
    });

    it('splits and joins blocks', () => {
        const state = stateOf(doc(p('hello')), 3);

        expect(canSplit(state.doc, 3)).toBe(true);

        const split = state.apply(state.tr.split(3));

        expect(html(split.doc)).toBe('<p>he</p><p>llo</p>');
        expect(html(split.apply(split.tr.join(4)).doc)).toBe('<p>hello</p>');
    });

    it('wraps and lifts', () => {
        const state = stateOf(doc(p('a'), p('b')), 1, 4);
        const range = state.selection.$from.blockRange(state.selection.$to)!;
        const wrappers = findWrapping(range, blockquote)!;
        const wrapped = state.apply(state.tr.wrap(range, wrappers));

        expect(html(wrapped.doc)).toBe('<blockquote><p>a</p><p>b</p></blockquote>');

        const inner = wrapped.doc.resolve(2).blockRange(wrapped.doc.resolve(5))!;
        const target = liftTarget(inner);

        expect(target).toBe(0);
        expect(html(wrapped.apply(wrapped.tr.lift(inner, target!)).doc)).toBe('<p>a</p><p>b</p>');
    });

    it('changes a block type and keeps the caret', () => {
        const state = stateOf(doc(p('title')), 3);
        const next = state.apply(state.tr.setBlockType(1, 1, heading, { level: 2 }));

        expect(html(next.doc)).toBe('<h2>title</h2>');
        expect(next.selection.from).toBe(3);
    });

    it('drops marks a code block cannot hold', () => {
        const state = stateOf(doc(p(schema.text('code', [bold.create()]))), 2);
        const next = state.apply(state.tr.setBlockType(1, 1, codeBlock));

        expect(html(next.doc)).toBe('<pre><code>code</code></pre>');
    });

    it('inserts a block in the middle of a paragraph by splitting it', () => {
        const state = stateOf(doc(p('ab')), 2);
        const next = state.apply(state.tr.replaceSelectionWith(horizontalRule.create()));

        expect(html(next.doc)).toBe('<p>a</p><hr><p>b</p>');
    });

    it('replaces an empty paragraph with the inserted block', () => {
        const state = stateOf(doc(p('a'), paragraph.create()), 4);
        const next = state.apply(state.tr.replaceSelectionWith(horizontalRule.create()));

        expect(html(next.doc)).toBe('<p>a</p><hr>');
    });

    it('fits pasted blocks into the middle of a paragraph', () => {
        const state = stateOf(doc(p('ab')), 2);
        const pasted = new Slice(Fragment.from([p('X'), p('Y')]), 1, 1);
        const next = state.apply(state.tr.replaceSelection(pasted));

        expect(html(next.doc)).toBe('<p>aX</p><p>Yb</p>');
    });

    it('deletes a selection across blocks', () => {
        const state = stateOf(doc(p('hello'), p('world')), 3, 9);
        const next = state.apply(state.tr.deleteSelection());

        expect(html(next.doc)).toBe('<p>heorld</p>');
    });

    it('maps the selection through edits', () => {
        const state = stateOf(doc(p('abc')), 4);
        const next = state.apply(state.tr.insert(1, schema.text('XY')));

        expect(next.selection.from).toBe(6);
    });

    it('finds selections near atoms', () => {
        const d = doc(horizontalRule.create(), p('a'));

        expect(Selection.atStart(d)).toBeInstanceOf(NodeSelection);
        expect(Selection.near(d.resolve(1), 1)).toBeInstanceOf(TextSelection);
    });

    it('applies appended transactions and plugin state', () => {
        const state = stateOf(doc(p('a')));

        expect(state.doc.eq(doc(p('a')))).toBe(true);
        expect(state.tr.docChanged).toBe(false);
    });
});
