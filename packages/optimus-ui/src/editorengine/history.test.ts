import { describe, expect, it } from 'vitest';
import { closeHistory, history, historyKey, redo, redoDepth, undo, undoDepth } from './history';
import { splitBlock } from './commands';
import { NodeSelection, Plugin, TextSelection } from './state';
import type { EditorState, Transaction } from './state';
import { bold, hr, doc, p, parseState, run, show, stateOf } from './test-support';

/** A state with the history plugin, starting at the given time, with a little editor around it. */
class Editor {
    state: EditorState;

    time = 1000;

    constructor(source: string, options?: Parameters<typeof history>[0], extra: readonly Plugin[] = []) {
        this.state = parseState(source, [history(options), ...extra]);
    }

    /** Applies a change made at the current time, `after` milliseconds after the previous one. */
    change(build: (tr: Transaction) => void, after = 100): this {
        this.time += after;

        const tr = this.state.tr;

        build(tr);
        tr.setTime(this.time);
        this.state = this.state.apply(tr);

        return this;
    }

    type(text: string, after = 100): this {
        for (const char of text) this.change((tr) => tr.insertText(char), after);

        return this;
    }

    backspace(after = 100): this {
        return this.change((tr) => {
            const { from } = tr.selection;

            tr.delete(from - 1, from);
        }, after);
    }

    undo(): boolean {
        return run(this.state, undo).applied && ((this.state = run(this.state, undo).state), true);
    }

    redo(): boolean {
        return run(this.state, redo).applied && ((this.state = run(this.state, redo).state), true);
    }

    get shown(): string {
        return show(this.state);
    }
}

describe('engine history', () => {
    it('starts empty, and undo and redo report nothing to do', () => {
        const editor = new Editor('p(a|)');

        expect(undoDepth(editor.state)).toBe(0);
        expect(redoDepth(editor.state)).toBe(0);
        expect(undo(editor.state)).toBe(false);
        expect(redo(editor.state)).toBe(false);
    });

    it('reports nothing to do on a state without the plugin', () => {
        const state = parseState('p(a|)');

        expect(undo(state)).toBe(false);
        expect(undoDepth(state)).toBe(0);
        expect(redoDepth(state)).toBe(0);
    });

    it('undoes and redoes a change, restoring the selection from before it', () => {
        const editor = new Editor('p(ab|)');

        editor.type('c', 0);

        expect(editor.shown).toBe('doc(p(abc|))');
        expect(undoDepth(editor.state)).toBe(1);

        expect(editor.undo()).toBe(true);
        expect(editor.shown).toBe('doc(p(ab|))');
        expect(undoDepth(editor.state)).toBe(0);
        expect(redoDepth(editor.state)).toBe(1);

        expect(editor.redo()).toBe(true);
        expect(editor.shown).toBe('doc(p(abc|))');
        expect(undoDepth(editor.state)).toBe(1);
        expect(redoDepth(editor.state)).toBe(0);
    });

    it('answers without changing anything when called without dispatch', () => {
        const editor = new Editor('p(a|)').type('b');

        expect(undo(editor.state)).toBe(true);
        expect(editor.shown).toBe('doc(p(ab|))');
        expect(undoDepth(editor.state)).toBe(1);
    });

    it('groups a burst of typing into one step', () => {
        const editor = new Editor('p(|)').type('hello');

        expect(undoDepth(editor.state)).toBe(1);

        editor.undo();

        expect(editor.shown).toBe('doc(p(|))');
    });

    it('keeps grouping while each key comes within the delay of the previous one', () => {
        const editor = new Editor('p(|)', { newGroupDelay: 500 }).type('abcdef', 400);

        expect(undoDepth(editor.state)).toBe(1);
    });

    it('starts a new step after a pause', () => {
        const editor = new Editor('p(|)').type('ab').type('c', 2000).type('d');

        expect(undoDepth(editor.state)).toBe(2);

        editor.undo();

        expect(editor.shown).toBe('doc(p(ab|))');

        editor.undo();

        expect(editor.shown).toBe('doc(p(|))');
    });

    it('honours the newGroupDelay option', () => {
        const editor = new Editor('p(|)', { newGroupDelay: 50 }).type('abc', 100);

        expect(undoDepth(editor.state)).toBe(3);
    });

    it('groups backspacing with typing next to it', () => {
        const editor = new Editor('p(|)').type('abc').backspace();

        expect(editor.shown).toBe('doc(p(ab|))');
        expect(undoDepth(editor.state)).toBe(1);
    });

    it('starts a new step when typing jumps to another place', () => {
        const editor = new Editor('p(ab|)').type('c');

        editor.change((tr) => tr.setSelection(TextSelection.create(tr.doc, 2)));
        editor.type('x');

        expect(editor.shown).toBe('doc(p(ax|bc))');
        expect(undoDepth(editor.state)).toBe(2);
    });

    it('never groups a structural change with typing', () => {
        const editor = new Editor('p(ab|)').type('c');

        editor.change((tr) => tr.split(tr.selection.from));

        expect(undoDepth(editor.state)).toBe(2);

        editor.undo();

        expect(editor.shown).toBe('doc(p(abc|))');
    });

    it('does not group changes made with a range selected', () => {
        const editor = new Editor('p(a<bc>d)');

        editor.change((tr) => tr.insertText('X'));
        editor.type('Y');

        expect(undoDepth(editor.state)).toBe(2);
    });

    it('starts a new step when closeHistory is applied', () => {
        const editor = new Editor('p(|)').type('ab');

        editor.change((tr) => {
            closeHistory(tr);
            tr.insertText('c');
        });
        editor.type('d');

        expect(undoDepth(editor.state)).toBe(2);

        editor.undo();

        expect(editor.shown).toBe('doc(p(ab|))');
    });

    it('lets a closeHistory transaction that changes nothing close the step for the next change', () => {
        const editor = new Editor('p(|)').type('ab');

        editor.change((tr) => closeHistory(tr));
        editor.type('c');

        expect(undoDepth(editor.state)).toBe(2);
    });

    it('does not record transactions that changed nothing', () => {
        const editor = new Editor('p(a|)');

        editor.change((tr) => tr.setSelection(TextSelection.create(tr.doc, 1)));
        editor.change((tr) => tr.setMeta('x', 1));

        expect(undoDepth(editor.state)).toBe(0);
    });

    it('clears the redo stack on a new change', () => {
        const editor = new Editor('p(|)').type('a').type('b', 2000);

        editor.undo();

        expect(redoDepth(editor.state)).toBe(1);

        editor.type('z', 2000);

        expect(redoDepth(editor.state)).toBe(0);
        expect(editor.redo()).toBe(false);
    });

    it('undoes and redoes through several steps in order', () => {
        const editor = new Editor('p(|)').type('a', 0).type('b', 1000).type('c', 1000);

        expect(undoDepth(editor.state)).toBe(3);

        editor.undo();
        expect(editor.shown).toBe('doc(p(ab|))');
        editor.undo();
        expect(editor.shown).toBe('doc(p(a|))');
        editor.undo();
        expect(editor.shown).toBe('doc(p(|))');
        expect(editor.undo()).toBe(false);

        editor.redo();
        editor.redo();
        editor.redo();
        expect(editor.shown).toBe('doc(p(abc|))');
        expect(editor.redo()).toBe(false);
    });

    it('caps the number of steps at depth', () => {
        const editor = new Editor('p(|)', { depth: 3 }).type('abcdef', 1000);

        expect(undoDepth(editor.state)).toBe(3);

        editor.undo();
        editor.undo();
        editor.undo();

        expect(editor.undo()).toBe(false);
        expect(editor.shown).toBe('doc(p(abc|))');
    });

    it('does not record a change that opts out with addToHistory false', () => {
        const editor = new Editor('p(a|)');

        editor.change((tr) => tr.insertText('b').setMeta('addToHistory', false));

        expect(editor.shown).toBe('doc(p(ab|))');
        expect(undoDepth(editor.state)).toBe(0);
        expect(editor.undo()).toBe(false);
    });

    it('keeps the steps it has when an unrecorded change comes in between', () => {
        const editor = new Editor('p(a|)').type('b', 0);

        editor.change((tr) => tr.insertText('X', 1, 1).setMeta('addToHistory', false), 2000);

        expect(undoDepth(editor.state)).toBe(1);
        expect(redoDepth(editor.state)).toBe(0);
    });

    it('does not group typing across an unrecorded change', () => {
        const editor = new Editor('p(a|)').type('b');

        editor.change((tr) => tr.insertText('X', 1, 1).setMeta('addToHistory', false));
        editor.type('c');

        expect(undoDepth(editor.state)).toBe(2);
    });

    it('restores a node selection', () => {
        const editor = new Editor('p(a), hr, p(b)');

        editor.change((tr) => tr.setSelection(NodeSelection.create(tr.doc, 3)));
        editor.change((tr) => tr.deleteSelection());

        expect(editor.shown).toBe('doc(p(a), p(b))'.replace('p(b)', 'p(|b)'));

        editor.undo();

        expect(editor.shown).toBe('doc(p(a), {hr}, p(b))');
    });

    it('restores a selection past the end of a smaller document by clamping', () => {
        const editor = new Editor('p(abcdef|)');

        editor.change((tr) => tr.delete(1, 7), 1000);
        editor.undo();

        expect(editor.shown).toBe('doc(p(abcdef|))');
        expect(editor.redo()).toBe(true);
        expect(editor.state.doc.textContent).toBe('');
        expect(editor.state.selection.from).toBeLessThanOrEqual(editor.state.doc.content.size);
    });

    it('restores the selection after the change when redoing', () => {
        const editor = new Editor('p(a|)');

        editor.change((tr) => tr.insertText('bc'));
        editor.undo();
        editor.redo();

        expect(editor.shown).toBe('doc(p(abc|))');
    });

    it('restores the stored marks of the state it goes back to', () => {
        const editor = new Editor('p(a|)');

        editor.change((tr) => tr.addStoredMark(bold.create()));
        editor.type('b');
        editor.undo();

        expect(editor.shown).toBe('doc(p(a|)) +[bold]');
    });

    it('treats the changes of plugins that append transactions as part of the step that caused them', () => {
        const shout = new Plugin({
            appendTransaction: (trs, _old, state) => {
                if (!trs.some((tr) => tr.docChanged) || trs.some((tr) => tr.getMeta('history$')) || state.doc.textContent.endsWith('!')) return null;

                return state.tr.insertText('!', state.doc.content.size - 1);
            }
        });
        const editor = new Editor('p(|)', undefined, [shout]).type('a', 1000);

        expect(editor.state.doc.textContent).toBe('a!');
        expect(undoDepth(editor.state)).toBe(1);

        editor.undo();

        expect(editor.state.doc.textContent).toBe('');
    });

    it('does not record what a plugin appends after an undo', () => {
        const editor = new Editor('p(|)').type('a', 1000);

        editor.undo();

        expect(undoDepth(editor.state)).toBe(0);
        expect(redoDepth(editor.state)).toBe(1);
    });

    it('works with commands that dispatch several changes into one transaction', () => {
        const editor = new Editor('p(ab|cd)');

        editor.change((tr) => {
            tr.split(tr.selection.from);
            tr.insertText('X');
        });

        expect(undoDepth(editor.state)).toBe(1);

        editor.undo();

        expect(editor.shown).toBe('doc(p(ab|cd))');
    });

    it('records a command applied through splitBlock as one step', () => {
        const editor = new Editor('p(ab|cd)');

        editor.state = run(editor.state, splitBlock).state;

        expect(undoDepth(editor.state)).toBe(1);

        editor.undo();

        expect(editor.shown).toBe('doc(p(ab|cd))');
    });

    it('scrolls the selection into view and tags the transaction', () => {
        const editor = new Editor('p(a|)').type('b');
        let seen: Transaction | undefined;

        undo(editor.state, (tr) => (seen = tr));

        expect(seen!.scrolledIntoView).toBe(true);
        expect(seen!.getMeta('history$')).toEqual({ undo: true });
    });

    it('exposes its state through the key', () => {
        const editor = new Editor('p(a|)').type('b');
        const state = historyKey.getState(editor.state)!;

        expect(state.done).toHaveLength(1);
        expect(state.done[0].doc.textContent).toBe('a');
        expect(state.done[0].selection).toEqual({ kind: 'text', anchor: 2, head: 2 });
        expect(state.undone).toHaveLength(0);
    });

    it('shares the untouched parts of the document between steps', () => {
        const big = doc(p('one'), p('two'), p('three'));
        const state = stateOf(big, [history()]);
        const next = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 2)).insertText('X'));

        expect(historyKey.getState(next)!.done[0].doc.child(2)).toBe(next.doc.child(2));
        expect(hr().type.name).toBe('horizontalRule');
    });
});
