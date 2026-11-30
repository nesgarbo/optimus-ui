import { describe, expect, it } from 'vitest';
import { InputRule, closeDoubleQuote, closeSingleQuote, ellipsis, emDash, inputRules, openDoubleQuote, openSingleQuote, smartQuotes, textblockTypeInputRule, undoInputRule, wrappingInputRule } from './inputrules';
import type { EditorState, Plugin } from './state';
import { TextSelection } from './state';
import { blockquote, bulletList, codeMark, doc, heading, orderedList, p, code, parseState, run, show, stateOf, testSchema } from './test-support';
import type { EditorView } from './view';

/**
 * A stand-in for the view that does what it does with typed text: ask the plugins' handleTextInput,
 * and insert the text itself when none takes it.
 */
class FakeView {
    composing = false;

    constructor(public state: EditorState) {}

    dispatch(tr: Parameters<EditorState['apply']>[0]): void {
        this.state = this.state.apply(tr);
    }

    type(text: string): void {
        for (const char of text) {
            const { from, to } = this.state.selection;
            const handled = this.state.plugins.some((plugin) => plugin.props.handleTextInput?.call(plugin, this as unknown as EditorView, from, to, char, () => this.state.tr.insertText(char, from, to)));

            if (!handled) this.dispatch(this.state.tr.insertText(char, from, to));
        }
    }
}

const rule = (r: InputRule | readonly InputRule[]): Plugin => inputRules({ rules: Array.isArray(r) ? r : [r as InputRule] });

function typed(source: string, rules: readonly InputRule[], text: string): FakeView {
    const view = new FakeView(parseState(source, [rule(rules)]));

    view.type(text);

    return view;
}

const headingRule = textblockTypeInputRule(/^(#{1,6})\s$/, heading, (match) => ({ level: match[1].length }));
const quoteRule = wrappingInputRule(/^\s*>\s$/, blockquote);
const bulletRule = wrappingInputRule(/^\s*([-+*])\s$/, bulletList);
const orderedRule = wrappingInputRule(
    /^(\d+)\.\s$/,
    orderedList,
    (match) => ({ order: +match[1] }),
    (match, node) => node.childCount + node.attrs['order'] === +match[1]
);

describe('engine input rules', () => {
    it('replaces typed text with a string', () => {
        expect(show(typed('p(a|)', [emDash], '--').state)).toBe('doc(p(a—|))');
        expect(show(typed('p(a|)', [ellipsis], '...').state)).toBe('doc(p(a…|))');
    });

    it('only replaces the first group of the match with a string handler', () => {
        const state = typed('p(|)', [new InputRule(/a(b)$/, 'X')], 'ab').state;

        expect(show(state)).toBe('doc(p(aX|))');
    });

    it('keeps the text that follows the group', () => {
        const state = typed('p(|)', [new InputRule(/(\d)px\s$/, 'U')], '5px ').state;

        expect(show(state)).toBe('doc(p(Upx |))');
    });

    it('applies smart quotes', () => {
        const state = typed('p(|)', smartQuotes, "\"hi\" it's 'x'").state;

        expect(state.doc.textContent).toBe('“hi” it’s ‘x’');
        expect(openDoubleQuote.match.test('"')).toBe(true);
        expect(closeDoubleQuote.match.test('a"')).toBe(true);
        expect(openSingleQuote.match.test(" '")).toBe(true);
        expect(closeSingleQuote.match.test("a'")).toBe(true);
    });

    it('turns "# " at the start of a paragraph into a heading', () => {
        const state = typed('p(|)', [headingRule], '## ').state;

        expect(show(state)).toBe('doc(h2(|))');
    });

    it('does not turn "# " in the middle of a paragraph into a heading', () => {
        const state = typed('p(a|)', [headingRule], '# ').state;

        expect(show(state)).toBe('doc(p(a# |))');
    });

    it('keeps the text after the cursor when changing the block type', () => {
        const state = typed('p(|rest)', [headingRule], '# ').state;

        expect(show(state)).toBe('doc(h1(|rest))');
    });

    it('wraps a paragraph in a blockquote', () => {
        expect(show(typed('p(|)', [quoteRule], '> ').state)).toBe('doc(bq(p(|)))');
        expect(show(typed('p(|x)', [quoteRule], '> ').state)).toBe('doc(bq(p(|x)))');
    });

    it('wraps a paragraph in a list', () => {
        expect(show(typed('p(|)', [bulletRule], '- ').state)).toBe('doc(ul(li(p(|))))');
        expect(show(typed('p(|)', [bulletRule], '* ').state)).toBe('doc(ul(li(p(|))))');
    });

    it('computes the attributes of the wrapper from the match', () => {
        const state = typed('p(|)', [orderedRule], '3. ').state;

        expect(state.doc.firstChild!.type).toBe(orderedList);
        expect(state.doc.firstChild!.attrs['order']).toBe(3);
    });

    it('joins with a list of the same type right above', () => {
        const state = typed('ul(li(p(a))), p(|)', [bulletRule], '- ').state;

        expect(show(state)).toBe('doc(ul(li(p(a)), li(p(|))))');
    });

    it('lets the join predicate refuse the join', () => {
        const state = typed('ol(li(p(a))), p(|)', [orderedRule], '3. ').state;

        expect(state.doc.childCount).toBe(2);
        expect(state.doc.child(1).attrs['order']).toBe(3);
    });

    it('joins when the join predicate agrees', () => {
        const state = typed('ol(li(p(a))), p(|)', [orderedRule], '2. ').state;

        expect(state.doc.childCount).toBe(1);
        expect(state.doc.firstChild!.childCount).toBe(2);
    });

    it('does nothing when the wrapping is not possible', () => {
        const state = typed('code(|)', [new InputRule(/^>\s$/, (s, m, start, end) => wrappingInputRule(/x/, bulletList).handler(s, m, start, end), { inCode: true })], '> ').state;

        expect(state.doc.firstChild!.type.name).toBe('codeBlock');
        expect(state.doc.textContent).toBe('> ');
    });

    it('ignores rules in code blocks unless they ask for it', () => {
        expect(show(typed('code(|)', [emDash], '--').state)).toBe('doc(code(--|))');
        expect(show(typed('code(|)', [new InputRule(/--$/, '—', { inCode: true })], '--').state)).toBe('doc(code(—|))');
    });

    it('applies code-only rules in code blocks only', () => {
        const only = new InputRule(/;;$/, '!', { inCode: 'only' });

        expect(show(typed('code(|)', [only], ';;').state)).toBe('doc(code(!|))');
        expect(show(typed('p(|)', [only], ';;').state)).toBe('doc(p(;;|))');
    });

    it('ignores rules inside a code mark when they ask not to apply there', () => {
        const state = stateOf(doc(p(testSchema.text('a|', [codeMark.create()]))), [rule([emDash])]);
        const view = new FakeView(state);

        view.type('--');

        expect(view.state.doc.textContent).toBe('a--');

        const free = new InputRule(/--$/, '—');
        const marked = new FakeView(stateOf(doc(p(testSchema.text('a|', [codeMark.create()]))), [rule([free])]));

        marked.type('--');

        expect(marked.state.doc.textContent).toBe('a—');
    });

    it('does not run while composing', () => {
        const view = new FakeView(parseState('p(a|)', [rule([emDash])]));

        view.composing = true;
        view.type('--');

        expect(view.state.doc.textContent).toBe('a--');
    });

    it('goes on to the next rule when a handler returns null', () => {
        const declined = new InputRule(/--$/, () => null);
        const state = typed('p(a|)', [declined, emDash], '--').state;

        expect(state.doc.textContent).toBe('a—');
    });

    it('matches against the text typed together with the text before the cursor', () => {
        const state = typed('p(a-|)', [emDash], '-').state;

        expect(state.doc.textContent).toBe('a—');
    });

    it('takes the first rule that matches', () => {
        const state = typed('p(|)', [new InputRule(/x$/, '1'), new InputRule(/x$/, '2')], 'x').state;

        expect(state.doc.textContent).toBe('1');
    });

    it('exposes a spec callers can tag', () => {
        const plugin = rule([emDash]);

        (plugin.spec as { markdownRules?: boolean }).markdownRules = true;

        expect((plugin.spec as { markdownRules?: boolean }).markdownRules).toBe(true);
        expect(plugin.spec['isInputRules']).toBe(true);
    });

    describe('undoInputRule', () => {
        it('takes back the rule that just ran, restoring what was typed', () => {
            const view = typed('p(|)', [headingRule], '## ');

            expect(show(view.state)).toBe('doc(h2(|))');

            const undone = run(view.state, undoInputRule);

            expect(undone.applied).toBe(true);
            expect(show(undone.state)).toBe('doc(p(## |))');
        });

        it('takes back a string replacement', () => {
            const view = typed('p(a|)', [emDash], '--');
            const undone = run(view.state, undoInputRule);

            expect(show(undone.state)).toBe('doc(p(a--|))');
        });

        it('takes back a wrapping', () => {
            const view = typed('p(|)', [bulletRule], '- ');
            const undone = run(view.state, undoInputRule);

            expect(show(undone.state)).toBe('doc(p(- |))');
        });

        it('does nothing when no rule has just run', () => {
            const view = new FakeView(parseState('p(a|)', [rule([emDash])]));

            view.type('x');

            expect(run(view.state, undoInputRule).applied).toBe(false);
        });

        it('forgets the rule once the selection moves', () => {
            const view = typed('p(|)', [headingRule], '# ');
            const moved = view.state.apply(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1)));

            expect(run(moved, undoInputRule).applied).toBe(false);
        });

        it('forgets the rule once the document changes', () => {
            const view = typed('p(a|)', [emDash], '--');
            const changed = view.state.apply(view.state.tr.insertText('z'));

            expect(run(changed, undoInputRule).applied).toBe(false);
        });

        it('keeps the rule across transactions that change neither', () => {
            const view = typed('p(a|)', [emDash], '--');
            const same = view.state.apply(view.state.tr.setMeta('anything', true));

            expect(run(same, undoInputRule).applied).toBe(true);
        });

        it('is not offered for a rule that is not undoable', () => {
            const view = typed('p(a|)', [new InputRule(/--$/, '—', { undoable: false })], '--');

            expect(view.state.doc.textContent).toBe('a—');
            expect(run(view.state, undoInputRule).applied).toBe(false);
        });

        it('works as a probe without dispatch', () => {
            const view = typed('p(a|)', [emDash], '--');

            expect(undoInputRule(view.state)).toBe(true);
            expect(show(view.state)).toBe('doc(p(a—|))');
        });

        it('leaves the restored text alone, so typing on does not trigger the rule again', () => {
            const view = typed('p(a|)', [emDash], '--');

            view.state = run(view.state, undoInputRule).state;
            view.type('x');

            expect(view.state.doc.textContent).toBe('a--x');
        });
    });
});
