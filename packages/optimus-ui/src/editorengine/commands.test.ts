import { describe, expect, it } from 'vitest';
import { autoJoin, baseKeymap, chainCommands, macBaseKeymap, pcBaseKeymap, toggleMark } from './commands';
import { keydownHandler, normalizeKeyName } from './keymap';
import { wrapInList } from './schemalist';
import type { EditorState } from './state';
import { bold, bulletList, commandFor, doc, italic, p, parseState, run, show, stateOf, testSchema } from './test-support';
import type { EditorView } from './view';

/*
 * Differential cases: [command, input, expected]. The expected strings are what ProseMirror's own
 * commands (prosemirror-commands 1.7, prosemirror-schema-list 1.5) produce for the same document and
 * selection - the engine's commands are ports and must keep agreeing with them. The notation is the
 * one `show` prints: `|` a cursor, `<` `>` a range, `{x}` a selected node.
 */
const CASES: ReadonlyArray<readonly [string, string, string]> = [
    ['backspace', 'p(a), p(|b)', 'doc(p(a|b))'],
    ['backspace', 'p(|a)', 'false'],
    ['backspace', 'p(a), p(|)', 'doc(p(a|))'],
    ['backspace', 'p(a), p(|b)', 'doc(p(a|b))'],
    ['backspace', 'ul(li(p(a))), p(|b)', 'doc(ul(li(p(a)), li(p(|b))))'],
    ['backspace', 'ul(li(p(a)), li(p(|b)))', 'doc(ul(li(p(a), p(|b))))'],
    ['backspace', 'ul(li(p(|a)))', 'doc(p(|a))'],
    ['backspace', 'ul(li(p(a), ul(li(p(|b)))))', 'doc(ul(li(p(a), p(|b))))'],
    ['backspace', 'bq(p(|a))', 'doc(p(|a))'],
    ['backspace', 'bq(p(a)), p(|b)', 'doc(bq(p(a), p(|b)))'],
    ['backspace', 'p(x), bq(p(|a))', 'doc(p(x), p(|a))'],
    ['backspace', 'hr, p(|a)', 'doc(p(|a))'],
    ['backspace', 'p(a), hr, p(|b)', 'doc(p(a), p(|b))'],
    ['backspace', 'hr, p(|)', 'doc({hr})'],
    ['backspace', 'p(x), hr, p(|)', 'doc(p(x), {hr})'],
    ['backspace', 'h1(a), p(|b)', 'doc(h1(a|b))'],
    ['backspace', 'p(a), h1(|b)', 'doc(p(a|b))'],
    ['backspace', 'code(a), p(|b)', 'doc(code(a|b))'],
    ['backspace', 'ul(li(p(a))), ul(li(p(|b)))', 'doc(ul(li(p(a)), li(p(|b))))'],
    ['backspace', 'ul(li(p(a))), ol(li(p(|b)))', 'doc(ul(li(p(a)), li(p(|b))))'],
    ['backspace', 'bq(p(a)), bq(p(|b))', 'doc(bq(p(a), p(|b)))'],
    ['backspace', 'p(|a), p(b)', 'false'],
    ['backspace', 'p(a<b>c)', 'doc(p(a|c))'],
    ['backspace', 'p(a<b), p(c>d)', 'doc(p(a|d))'],
    ['backspace', '{hr}, p(a)', 'doc(p(|a))'],
    ['backspace', 'p(a), {hr}', 'doc(p(a|))'],
    ['backspace', 'ul(li(p(a), p(|b)))', 'doc(ul(li(p(a|b))))'],
    ['backspace', 'ul(li(p(a)), li(p(b), p(|c)))', 'doc(ul(li(p(a)), li(p(b|c))))'],
    ['backspace', 'ul(li(p(|)))', 'doc(p(|))'],
    ['backspace', 'p(a), ul(li(p(|)))', 'doc(p(a), p(|))'],
    ['backspace', 'ul(li(p(a)), li(p(|)))', 'doc(ul(li(p(a), p(|))))'],
    ['backspace', 'bq(p(a), p(|))', 'doc(bq(p(a|)))'],
    ['backspace', 'bq(p(|))', 'doc(p(|))'],
    ['backspace', 'p(x), bq(p(|))', 'doc(p(x), p(|))'],
    ['backspace', 'hr, bq(p(|))', 'doc(hr, p(|))'],
    ['backspace', 'hr, ul(li(p(|)))', 'doc(hr, p(|))'],
    ['backspace', 'bq(hr, p(|a))', 'doc(bq(p(|a)))'],
    ['backspace', 'p(a), ul(li(p(|b)))', 'doc(p(a), p(|b))'],
    ['backspace', 'ul(li(p(a))), bq(p(|b))', 'doc(ul(li(p(a))), p(|b))'],
    ['backspace', 'bq(p(a)), ul(li(p(|b)))', 'doc(bq(p(a), ul(li(p(|b)))))'],
    ['delete', 'p(a|), p(b)', 'doc(p(a|b))'],
    ['delete', 'p(a|)', 'false'],
    ['delete', 'p(a|), hr', 'doc(p(a|))'],
    ['delete', 'p(a|), hr, p(b)', 'doc(p(a|), p(b))'],
    ['delete', 'p(|), hr', 'doc({hr})'],
    ['delete', 'p(|), hr, p(b)', 'doc({hr}, p(b))'],
    ['delete', 'p(a|), ul(li(p(b)))', 'doc(p(a|), p(b))'],
    ['delete', 'ul(li(p(a|))), p(b)', 'doc(ul(li(p(a|)), li(p(b))))'],
    ['delete', 'ul(li(p(a|)), li(p(b)))', 'doc(ul(li(p(a|), p(b))))'],
    ['delete', 'ul(li(p(a|), ul(li(p(b)))))', 'doc(ul(li(p(a|), p(b))))'],
    ['delete', 'bq(p(a|)), p(b)', 'doc(bq(p(a|), p(b)))'],
    ['delete', 'p(a|), bq(p(b))', 'doc(p(a|), p(b))'],
    ['delete', 'bq(p(a|)), bq(p(b))', 'doc(bq(p(a|), p(b)))'],
    ['delete', 'p(|), p(b)', 'doc(p(|b))'],
    ['delete', 'p(|), bq(p(b))', 'doc(p(|), p(b))'],
    ['delete', 'p(a|), {hr}', 'doc(p(a|))'],
    ['delete', 'h1(a|), p(b)', 'doc(h1(a|b))'],
    ['delete', 'p(a|), code(b)', 'doc(p(a|b))'],
    ['delete', 'ul(li(p(a|))), ul(li(p(b)))', 'doc(ul(li(p(a|)), li(p(b))))'],
    ['delete', 'ul(li(p(|))), p(b)', 'doc(ul(li(p(|)), li(p(b))))'],
    ['delete', 'ul(li(p(a|), p(b)))', 'doc(ul(li(p(a|b))))'],
    ['selectNodeBackward', 'hr, p(|a)', 'doc({hr}, p(a))'],
    ['selectNodeBackward', 'p(a), p(|b)', 'doc({p(a)}, p(b))'],
    ['selectNodeBackward', 'p(a|)', 'false'],
    ['selectNodeForward', 'p(a|), hr', 'doc(p(a), {hr})'],
    ['selectNodeForward', 'p(a|), p(b)', 'doc(p(a), {p(b)})'],
    ['joinUp', 'ul(li(p(a))), ul(li(p(|b)))', 'doc(ul(li(p(a)), li(p(|b))))'],
    ['joinUp', 'p(a), p(|b)', 'false'],
    ['joinUp', 'ul(li(p(a))), {ul(li(p(b)))}', 'doc({ul(li(p(a)), li(p(b)))})'],
    ['joinDown', 'ul(li(p(|a))), ul(li(p(b)))', 'doc(ul(li(p(|a)), li(p(b))))'],
    ['joinDown', 'bq(p(|a)), bq(p(b))', 'doc(bq(p(|a), p(b)))'],
    ['joinDown', '{bq(p(a))}, bq(p(b))', 'doc({bq(p(a), p(b))})'],
    ['enter', 'p(ab|)', 'doc(p(ab), p(|))'],
    ['enter', 'p(a|b)', 'doc(p(a), p(|b))'],
    ['enter', 'p(|ab)', 'doc(p(), p(|ab))'],
    ['enter', 'p(a<b>c)', 'doc(p(a), p(|c))'],
    ['enter', 'h1(ab|)', 'doc(h1(ab), p(|))'],
    ['enter', 'h1(a|b)', 'doc(h1(a), h1(|b))'],
    ['enter', 'h1(|ab)', 'doc(p(), h1(|ab))'],
    ['enter', 'h2(|)', 'doc(h2(), p(|))'],
    ['enter', 'code(a|b)', 'doc(code(a\n|b))'],
    ['enter', 'code(ab|)', 'doc(code(ab\n|))'],
    ['enter', 'bq(p(a|))', 'doc(bq(p(a), p(|)))'],
    ['enter', 'bq(p(a), p(|))', 'doc(bq(p(a)), p(|))'],
    ['enter', 'bq(p(|))', 'doc(p(|))'],
    ['enter', 'bq(p(|), p(a))', 'doc(p(|), bq(p(a)))'],
    ['enter', 'bq(p(a), p(|), p(b))', 'doc(bq(p(a)), bq(p(|), p(b)))'],
    ['enter', 'ul(li(p(a|)))', 'doc(ul(li(p(a), p(|))))'],
    ['enter', 'ul(li(p(a|b)))', 'doc(ul(li(p(a), p(|b))))'],
    ['enter', 'ul(li(p(|)))', 'doc(p(|))'],
    ['enter', 'p(a), {hr}', 'doc(p(a), hr, p(|))'],
    ['enter', '{hr}, p(a)', 'doc(p(|), hr, p(a))'],
    ['enter', 'p(a), {hr}, p(b)', 'doc(p(a), hr, p(|), p(b))'],
    ['enter', 'bq(p(a), {hr})', 'doc(bq(p(a), hr, p(|)))'],
    ['enter', 'p(b[ab|])', 'doc(p(b[ab]), p(|))'],
    ['enter', 'p(a[x|]b)', 'doc(p(a[x]), p(|b))'],
    ['enter', 'p(a|b[c])', 'doc(p(a), p(b[|c]))'],
    ['newlineInCode', 'code(a|b)', 'doc(code(a\n|b))'],
    ['newlineInCode', 'p(a|b)', 'false'],
    ['exitCode', 'code(a|b)', 'doc(code(ab), p(|))'],
    ['exitCode', 'p(a|)', 'false'],
    ['exitCode', 'bq(code(a|))', 'doc(bq(code(a), p(|)))'],
    ['exitCode', 'ul(li(p(x), code(a|)))', 'doc(ul(li(p(x), code(a), p(|))))'],
    ['createParagraphNear', '{hr}', 'doc(hr, p(|))'],
    ['createParagraphNear', 'p(a), {hr}', 'doc(p(a), hr, p(|))'],
    ['createParagraphNear', 'p(a), {hr}, p(b)', 'doc(p(a), hr, p(|), p(b))'],
    ['createParagraphNear', 'p(a|)', 'false'],
    ['liftEmptyBlock', 'bq(p(|))', 'doc(p(|))'],
    ['liftEmptyBlock', 'bq(p(a), p(|))', 'doc(bq(p(a)), p(|))'],
    ['liftEmptyBlock', 'bq(p(|), p(a))', 'doc(p(|), bq(p(a)))'],
    ['liftEmptyBlock', 'bq(p(a), p(|), p(b))', 'doc(bq(p(a)), bq(p(|), p(b)))'],
    ['liftEmptyBlock', 'p(|)', 'false'],
    ['liftEmptyBlock', 'ul(li(p(|)))', 'doc(p(|))'],
    ['liftEmptyBlock', 'ul(li(p(a)), li(p(|)))', 'doc(ul(li(p(a))), p(|))'],
    ['splitBlock', 'p(a|b)', 'doc(p(a), p(|b))'],
    ['splitBlock', 'h1(a|)', 'doc(h1(a), p(|))'],
    ['splitBlock', 'h1(|a)', 'doc(p(), h1(|a))'],
    ['splitBlock', 'h1(a|b)', 'doc(h1(a), h1(|b))'],
    ['splitBlock', 'p(a<b>c)', 'doc(p(a), p(|c))'],
    ['splitBlock', 'bq(p(a|b))', 'doc(bq(p(a), p(|b)))'],
    ['splitBlock', 'ul(li(p(a|b)))', 'doc(ul(li(p(a), p(|b))))'],
    ['splitBlock', 'code(a|b)', 'doc(code(a), code(|b))'],
    ['splitBlock', '{hr}', 'false'],
    ['splitBlock', 'p(a), {hr}', 'false'],
    ['splitBlock', 'p(b[a|b])', 'doc(p(b[a]), p(b[|b]))'],
    ['splitBlockKeepMarks', 'p(b[a|b])', 'doc(p(b[a]), p(b[|b]))'],
    ['splitBlockKeepMarks', 'p(b[ab|])', 'doc(p(b[ab]), p(|)) +[bold]'],
    ['lift', 'bq(p(|a))', 'doc(p(|a))'],
    ['lift', 'bq(p(a), p(|b))', 'doc(bq(p(a)), p(|b))'],
    ['lift', 'bq(p(a), p(|b), p(c))', 'doc(bq(p(a)), p(|b), bq(p(c)))'],
    ['lift', 'bq(p(|a), p(b))', 'doc(p(|a), bq(p(b)))'],
    ['lift', 'bq(bq(p(|a)))', 'doc(bq(p(|a)))'],
    ['lift', 'p(|a)', 'false'],
    ['lift', 'ul(li(p(|a)))', 'doc(p(|a))'],
    ['lift', 'bq(p(<a), p(b>))', 'doc(p(<a), p(b>))'],
    ['wrapIn:blockquote', 'p(|a)', 'doc(bq(p(|a)))'],
    ['wrapIn:blockquote', 'p(<a), p(b>)', 'doc(bq(p(<a), p(b>)))'],
    ['wrapIn:blockquote', 'p(a), p(|b), p(c)', 'doc(p(a), bq(p(|b)), p(c))'],
    ['wrapIn:blockquote', 'bq(p(|a))', 'doc(bq(bq(p(|a))))'],
    ['wrapIn:blockquote', 'ul(li(p(|a)))', 'false'],
    ['wrapIn:blockquote', 'hr, p(|a)', 'doc(hr, bq(p(|a)))'],
    ['wrapIn:blockquote', '{hr}', 'doc(bq({hr}))'],
    ['wrapIn:bulletList', 'p(|a)', 'doc(ul(li(p(|a))))'],
    ['wrapIn:bulletList', 'p(<a), p(b>)', 'doc(ul(li(p(<a), p(b>))))'],
    ['wrapIn:blockquote', 'code(|a)', 'doc(bq(code(|a)))'],
    ['setBlockType:heading:2', 'p(|a)', 'doc(h2(|a))'],
    ['setBlockType:heading:2', 'h2(|a)', 'false'],
    ['setBlockType:heading:1', 'h2(|a)', 'doc(h1(|a))'],
    ['setBlockType:heading:2', 'p(<a), p(b>)', 'doc(h2(<a), h2(b>))'],
    ['setBlockType:heading:2', 'p(<a), hr, p(b>)', 'doc(h2(<a), hr, h2(b>))'],
    ['setBlockType:paragraph', 'h1(|a)', 'doc(p(|a))'],
    ['setBlockType:codeBlock', 'p(b[a|b])', 'doc(code(a|b))'],
    ['setBlockType:paragraph', 'code(a|b)', 'doc(p(a|b))'],
    ['setBlockType:heading:1', 'ul(li(p(|a)))', 'false'],
    ['setBlockType:heading:1', 'bq(p(|a))', 'doc(bq(h1(|a)))'],
    ['setBlockType:heading:1', '{hr}', 'false'],
    ['toggleMark:bold', 'p(a<bc>d)', 'doc(p(a<b[bc>]d))'],
    ['toggleMark:bold', 'p(a<b[bc]>d)', 'doc(p(a<bc>d))'],
    ['toggleMark:bold', 'p(<ab>, b[c]d)', 'doc(p(b[<ab>], b[c]d))'],
    ['toggleMark:bold', 'p(<a b[bc]d>)', 'doc(p(<a bcd>))'],
    ['toggleMark:bold', 'p(a|b)', 'doc(p(a|b)) +[bold]'],
    ['toggleMark:bold', 'p(a|)', 'doc(p(a|)) +[bold]'],
    ['toggleMark:bold', 'p(b[a|])', 'doc(p(b[a|])) +[]'],
    ['toggleMark:bold', 'p(b[a]|)', 'doc(p(b[a|])) +[]'],
    ['toggleMark:bold', 'p(<a), p(b>)', 'doc(p(b[<a]), p(b[b>]))'],
    ['toggleMark:bold', 'code(<a>)', 'false'],
    ['toggleMark:bold', 'code(a|)', 'false'],
    ['toggleMark:bold', '{hr}', 'false'],
    ['toggleMark:bold', 'p(< a >)', 'doc(p(< b[a] >))'],
    ['toggleMark:bold', 'p(< a b >c)', 'doc(p(< b[a b] >c))'],
    ['toggleMark:link', 'p(a<b>c)', 'doc(p(a<a[b>]c))'],
    ['toggleMark:bold', 'p(<~>)', 'doc(p(br))'],
    ['selectParentNode', 'bq(p(a|))', 'doc(bq({p(a)}))'],
    ['selectParentNode', 'p(a|)', 'doc({p(a)})'],
    ['selectParentNode', 'ul(li(p(a|)))', 'doc(ul(li({p(a)})))'],
    ['selectParentNode', '{hr}', 'false'],
    ['selectParentNode', 'bq(p(a)), {hr}', 'false'],
    ['selectAll', 'p(a|)', 'doc(<, p(a), >)'],
    ['selectTextblockStart', 'p(ab|c)', 'doc(p(|abc))'],
    ['selectTextblockEnd', 'p(a|bc)', 'doc(p(abc|))'],
    ['selectTextblockStart', '{hr}', 'false'],
    ['deleteSelection', 'p(a|b)', 'false'],
    ['deleteSelection', 'p(a<b>c)', 'doc(p(a|c))'],
    ['deleteSelection', 'p(a<b), p(c>d)', 'doc(p(a|d))'],
    ['deleteSelection', 'p(<a), p(b>)', 'doc(p(|))'],
    ['deleteSelection', '{hr}, p(a)', 'doc(p(|a))'],
    ['deleteSelection', 'p(a), {hr}', 'doc(p(a|))'],
    ['deleteSelection', 'ul(li(p(<a)), li(p(b>)))', 'doc(p(|))'],
    ['deleteSelection', 'ul(li(p(a<)), li(p(>b)))', 'doc(ul(li(p(a|b))))'],
    ['deleteSelection', 'bq(p(<a)), p(b>)', 'doc(p(|))']
];

describe('engine commands against the ProseMirror behaviour', () => {
    it.each(CASES)('%s on %s', (command, input, expected) => {
        const { applied, state } = run(parseState(input), commandFor(command));

        expect(applied ? show(state) : 'false').toBe(expected);
    });
});

describe('engine commands', () => {
    it('keeps the document valid after every case', () => {
        for (const [command, input] of CASES) {
            const { state } = run(parseState(input), commandFor(command));

            expect(() => state.doc.check(), `${command} on ${input}`).not.toThrow();
        }
    });

    it('turns hard breaks into newlines when a textblock becomes a code block', () => {
        const state = run(parseState('p(a~b|)'), commandFor('setBlockType:codeBlock')).state;

        expect(show(state)).toBe('doc(code(a\nb|))');
    });

    it('chainCommands stops at the first command that applies', () => {
        const calls: string[] = [];
        const no = () => {
            calls.push('no');

            return false;
        };
        const yes = () => {
            calls.push('yes');

            return true;
        };
        const never = () => {
            calls.push('never');

            return true;
        };

        expect(chainCommands(no, yes, never)(stateOf(doc(p('a'))))).toBe(true);
        expect(calls).toEqual(['no', 'yes']);
        expect(chainCommands(no)(stateOf(doc(p('a'))))).toBe(false);
    });

    it('autoJoin joins lists a command leaves side by side', () => {
        const state = parseState('ul(li(p(a))), p(|b)');
        const plain = run(state, wrapInList(bulletList));
        const joined = run(state, autoJoin(wrapInList(bulletList), ['bulletList']));

        expect(show(plain.state)).toBe('doc(ul(li(p(a))), ul(li(p(|b))))');
        expect(show(joined.state)).toBe('doc(ul(li(p(a)), li(p(|b))))');
    });

    it('autoJoin accepts a predicate', () => {
        const state = parseState('ul(li(p(a))), p(|b)');
        const never = run(
            state,
            autoJoin(wrapInList(bulletList), () => false)
        );

        expect(show(never.state)).toBe('doc(ul(li(p(a))), ul(li(p(|b))))');
    });

    describe('toggleMark', () => {
        it('toggles the stored marks at a cursor, and typing picks them up', () => {
            const on = run(parseState('p(a|b)'), toggleMark(bold)).state;

            expect(on.storedMarks?.map((mark) => mark.type.name)).toEqual(['bold']);

            const typed = on.apply(on.tr.insertText('X'));

            expect(show(typed)).toBe('doc(p(ab[X|]b))');
        });

        it('drops stored marks that are present at the cursor', () => {
            const off = run(parseState('p(b[a|b])'), toggleMark(bold)).state;

            expect(off.storedMarks).toEqual([]);
            expect(show(off.apply(off.tr.insertText('X')))).toBe('doc(p(b[a]X|b[b]))');
        });

        it('leaves leading and trailing whitespace of a range unmarked by default', () => {
            const state = run(parseState('p(<  ab  >)'), toggleMark(bold)).state;

            expect(show(state)).toBe('doc(p(<  b[ab]  >))');
        });

        it('marks the whitespace when asked to', () => {
            const state = run(parseState('p(<  ab  >)'), toggleMark(bold, null, { includeWhitespace: true })).state;

            expect(show(state)).toBe('doc(p(b[<  ab  >]))');
        });

        it('with removeWhenPresent false, adds the mark unless the whole range has it', () => {
            const command = toggleMark(bold, null, { removeWhenPresent: false });
            const partly = run(parseState('p(<a b[b]>)'), command).state;

            expect(show(partly)).toBe('doc(p(b[<a b>]))');

            const fully = run(parseState('p(<b[ab]>)'), command).state;

            expect(show(fully)).toBe('doc(p(<ab>))');
        });

        it('applies attributes of the mark', () => {
            const state = run(parseState('p(<ab>)'), toggleMark(testSchema.marks['link'], { href: 'https://y.test' })).state;

            expect(state.doc.firstChild!.firstChild!.marks[0].attrs['href']).toBe('https://y.test');
        });

        it('marks across the textblocks of a range', () => {
            const state = run(parseState('p(<a), p(b>)'), toggleMark(italic)).state;

            expect(state.doc.child(0).firstChild!.marks[0].type).toBe(italic);
            expect(state.doc.child(1).firstChild!.marks[0].type).toBe(italic);
        });

        it('keeps the selection while marking a range', () => {
            const before = parseState('p(a<bc>d)');
            const after = run(before, toggleMark(bold)).state;

            expect(after.selection.from).toBe(before.selection.from);
            expect(after.selection.to).toBe(before.selection.to);
        });
    });

    describe('selection after commands', () => {
        it('puts the cursor at the join point after joinBackward', () => {
            const state = run(parseState('p(ab), p(|cd)'), commandFor('joinBackward')).state;

            expect(state.selection.from).toBe(3);
            expect(state.selection.empty).toBe(true);
        });

        it('keeps a dispatchless probe free of side effects', () => {
            const state = parseState('p(ab), p(|cd)');

            expect(commandFor('joinBackward')(state)).toBe(true);
            expect(show(state)).toBe('doc(p(ab), p(|cd))');
        });

        it('reports nothing to do at the very start of the document', () => {
            const state = parseState('p(|ab)');

            expect(commandFor('backspace')(state)).toBe(false);
            expect(commandFor('delete')(state)).toBe(false);
        });

        it('uses the view to decide whether the cursor is at the start of a textblock', () => {
            const state = parseState('p(ab), p(c|d)');
            const view = { endOfTextblock: (dir: string) => dir === 'backward' } as unknown as EditorView;
            let next: EditorState = state;

            expect(commandFor('joinBackward')(state, (tr) => (next = state.apply(tr)), view)).toBe(true);
            expect(show(next)).toBe('doc(p(abc|d))');
        });

        it('selects a whole range of text across blocks with selectAll', () => {
            const state = run(parseState('p(a|), p(b)'), commandFor('selectAll')).state;

            expect(state.selection.from).toBe(0);
            expect(state.selection.to).toBe(state.doc.content.size);
        });
    });

    describe('baseKeymap', () => {
        it('binds the editing keys the way ProseMirror does', () => {
            for (const key of ['Enter', 'Mod-Enter', 'Backspace', 'Mod-Backspace', 'Shift-Backspace', 'Delete', 'Mod-Delete', 'Mod-a']) expect(pcBaseKeymap[key], key).toBeTypeOf('function');

            for (const key of ['Ctrl-h', 'Alt-Backspace', 'Ctrl-d', 'Ctrl-Alt-Backspace', 'Alt-Delete', 'Alt-d', 'Ctrl-a', 'Ctrl-e']) expect(macBaseKeymap[key], key).toBeTypeOf('function');

            for (const key of Object.keys(pcBaseKeymap)) expect(macBaseKeymap[key]).toBe(pcBaseKeymap[key]);
        });

        it('leaves Shift-Enter unbound', () => {
            expect(pcBaseKeymap['Shift-Enter']).toBeUndefined();
            expect(macBaseKeymap['Shift-Enter']).toBeUndefined();
            expect(baseKeymap['Shift-Enter']).toBeUndefined();
        });

        it('chooses the table for the platform', () => {
            expect(baseKeymap).toBe(/Mac|iP(hone|[oa]d)/.test(navigator.platform) ? macBaseKeymap : pcBaseKeymap);
        });
    });
});

describe('engine keymap', () => {
    const mac = /Mac|iP(hone|[oa]d)/.test(navigator.platform);

    it('normalizes key names with the modifiers in a fixed order', () => {
        expect(normalizeKeyName('Shift-Ctrl-Enter')).toBe('Shift-Ctrl-Enter');
        expect(normalizeKeyName('Ctrl-Shift-Enter')).toBe('Shift-Ctrl-Enter');
        expect(normalizeKeyName('Alt-Shift-a')).toBe('Shift-Alt-a');
        expect(normalizeKeyName('c-s-a-m-x')).toBe('Shift-Meta-Ctrl-Alt-x');
        expect(normalizeKeyName('Space')).toBe(' ');
        expect(normalizeKeyName('Mod-Space')).toBe(mac ? 'Meta- ' : 'Ctrl- ');
        expect(normalizeKeyName('Shift-Mod-z')).toBe(mac ? 'Shift-Meta-z' : 'Shift-Ctrl-z');
        expect(normalizeKeyName('Mod--')).toBe(mac ? 'Meta--' : 'Ctrl--');
        expect(normalizeKeyName('Cmd-b')).toBe('Meta-b');
        expect(normalizeKeyName('Control-b')).toBe('Ctrl-b');
        expect(normalizeKeyName('-')).toBe('-');
    });

    it('rejects an unknown modifier', () => {
        expect(() => normalizeKeyName('Hyper-a')).toThrow(/Unrecognized modifier/);
    });

    function fakeView(state: EditorState): { view: EditorView; dispatched: unknown[] } {
        const dispatched: unknown[] = [];
        const view = { state, dispatch: (tr: unknown) => dispatched.push(tr), endOfTextblock: () => true } as unknown as EditorView;

        return { view, dispatched };
    }

    function key(init: KeyboardEventInit & { keyCode?: number }): KeyboardEvent {
        const event = new KeyboardEvent('keydown', init);

        if (init.keyCode != null) Object.defineProperty(event, 'keyCode', { value: init.keyCode });

        return event;
    }

    it('runs the command bound to a key, and reports whether it handled it', () => {
        const hits: string[] = [];
        const handler = keydownHandler({
            Enter: () => (hits.push('enter'), true),
            'Mod-b': () => (hits.push('mod-b'), true),
            'Shift-Tab': () => (hits.push('shift-tab'), false)
        });
        const { view } = fakeView(stateOf(doc(p('a'))));
        const modKey = mac ? { metaKey: true } : { ctrlKey: true };

        expect(handler(view, key({ key: 'Enter' }))).toBe(true);
        expect(handler(view, key({ key: 'b', ...modKey }))).toBe(true);
        expect(handler(view, key({ key: 'Tab', shiftKey: true }))).toBe(false);
        expect(handler(view, key({ key: 'x' }))).toBe(false);
        expect(hits).toEqual(['enter', 'mod-b', 'shift-tab']);
    });

    it('matches a shifted character with or without the Shift prefix', () => {
        let count = 0;
        const handler = keydownHandler({
            '?': () => (count++, true),
            'Shift-/': () => ((count += 10), true)
        });
        const { view } = fakeView(stateOf(doc(p('a'))));

        expect(handler(view, key({ key: '?', shiftKey: true }))).toBe(true);
        expect(count).toBe(1);
    });

    it('falls back to the key code when a modifier changes the character', () => {
        let hit = false;
        const handler = keydownHandler({ 'Ctrl-z': () => (hit = true) });
        const { view } = fakeView(stateOf(doc(p('a'))));

        // A layout where Ctrl-Z reports another character, with the physical key code of Z.
        expect(handler(view, key({ key: 'я', ctrlKey: true, keyCode: 90 }))).toBe(true);
        expect(hit).toBe(true);
    });

    it('reads the key from the key code when the key is not reported', () => {
        let hit = false;
        const handler = keydownHandler({ Backspace: () => (hit = true) });
        const { view } = fakeView(stateOf(doc(p('a'))));

        expect(handler(view, key({ key: 'Unidentified', keyCode: 8 }))).toBe(true);
        expect(hit).toBe(true);
    });

    it('applies the base keymap to a view-less state through the handler', () => {
        const state = parseState('p(a), p(|b)');
        const { view, dispatched } = fakeView(state);
        const handler = keydownHandler(pcBaseKeymap);

        expect(handler(view, key({ key: 'Backspace' }))).toBe(true);
        expect(dispatched).toHaveLength(1);
    });
});
