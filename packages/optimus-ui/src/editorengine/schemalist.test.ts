import { describe, expect, it } from 'vitest';
import { bulletList, checkList, checkListItem, commandFor, listItem, orderedList, parseState, run, show } from './test-support';
import { liftListItem, sinkListItem, splitListItem, wrapInList, wrapRangeInList } from './schemalist';

/*
 * Differential cases: [command, input, expected], with the expected strings taken from
 * prosemirror-schema-list 1.5 run on the same documents (see commands.test.ts for the notation).
 */
const CASES: ReadonlyArray<readonly [string, string, string]> = [
    ['wrapInList:bulletList', 'p(|a)', 'doc(ul(li(p(|a))))'],
    ['wrapInList:orderedList', 'p(|a)', 'doc(ol(li(p(|a))))'],
    ['wrapInList:checkList', 'p(|a)', 'doc(cl(cli(p(|a))))'],
    ['wrapInList:bulletList', 'p(<a), p(b>)', 'doc(ul(li(p(<a)), li(p(b>))))'],
    ['wrapInList:bulletList', 'p(a), p(<b), p(c>), p(d)', 'doc(p(a), ul(li(p(<b)), li(p(c>))), p(d))'],
    ['wrapInList:bulletList', 'h1(|a)', 'false'],
    ['wrapInList:bulletList', 'bq(p(|a))', 'doc(bq(ul(li(p(|a)))))'],
    ['wrapInList:bulletList', 'bq(p(a), p(|b))', 'doc(bq(p(a), ul(li(p(|b)))))'],
    ['wrapInList:bulletList', 'ul(li(p(|a)))', 'false'],
    ['wrapInList:bulletList', 'ul(li(p(a)), li(p(|b)))', 'doc(ul(li(p(a), ul(li(p(|b))))))'],
    ['wrapInList:orderedList', 'ul(li(p(a)), li(p(|b)))', 'doc(ul(li(p(a), ol(li(p(|b))))))'],
    ['wrapInList:bulletList', 'ul(li(p(a), p(|b)))', 'doc(ul(li(p(a), ul(li(p(|b))))))'],
    ['wrapInList:bulletList', 'ul(li(p(a))), p(|b)', 'doc(ul(li(p(a))), ul(li(p(|b))))'],
    ['wrapInList:bulletList', 'p(a), ul(li(p(b)))', 'doc(ul(li(p(|a))), ul(li(p(b))))'],
    ['wrapInList:bulletList', 'p(<a), p(b>), ul(li(p(c)))', 'doc(ul(li(p(<a)), li(p(b>))), ul(li(p(c))))'],
    ['wrapInList:bulletList', 'code(|a)', 'false'],
    ['wrapInList:bulletList', '{hr}', 'false'],
    ['wrapInList:bulletList', 'hr, p(|a)', 'doc(hr, ul(li(p(|a))))'],
    ['wrapInList:orderedList', 'ul(li(p(a))), p(|b)', 'doc(ul(li(p(a))), ol(li(p(|b))))'],
    ['wrapInList:bulletList', 'ul(li(p(a)), li(p(<b)), li(p(c>)))', 'false'],
    ['wrapInList:checkList', 'ul(li(p(|a)))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a|b)))', 'doc(ul(li(p(a)), li(p(|b))))'],
    ['splitListItem:listItem', 'ul(li(p(ab|)))', 'doc(ul(li(p(ab)), li(p(|))))'],
    ['splitListItem:listItem', 'ul(li(p(|ab)))', 'doc(ul(li(p()), li(p(|ab))))'],
    ['splitListItem:listItem', 'ul(li(p(|)))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a)), li(p(|)))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a)), li(p(|)), li(p(b)))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(|)))))', 'doc(ul(li(p(a)), li(p(|))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(b)), li(p(|)))))', 'doc(ul(li(p(a), ul(li(p(b)))), li(p(|))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(b)), li(p(|)))), li(p(c)))', 'doc(ul(li(p(a), ul(li(p(b)))), li(p(|)), li(p(c))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(|)), li(p(b)))))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(b)), li(p(|)), li(p(c)))))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a), p(|)))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a), p(b|)))', 'doc(ul(li(p(a), p(b)), li(p(|))))'],
    ['splitListItem:listItem', 'ul(li(p(a<b>c)))', 'doc(ul(li(p(a)), li(p(|c))))'],
    ['splitListItem:listItem', 'ul(li(p(a<b), p(c>d)))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(b|c)))))', 'doc(ul(li(p(a), ul(li(p(b)), li(p(|c))))))'],
    ['splitListItem:listItem', 'p(a|)', 'false'],
    ['splitListItem:listItem', 'bq(p(a|))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(b[a|b])))', 'doc(ul(li(p(b[a])), li(p(b[|b]))))'],
    ['splitListItem:listItem', 'ul(li(p(b[ab|])))', 'doc(ul(li(p(b[ab])), li(p(|))))'],
    ['splitListItem:listItem', 'ul(li(p(a), bq(p(b|))))', 'false'],
    ['splitListItem:listItem', 'ul(li(p(a), bq(p(|))))', 'false'],
    ['splitListItem:checkListItem', 'cl(cli(p(a|b)))', 'doc(cl(cli(p(a)), cli(p(|b))))'],
    ['splitListItem:checkListItem', 'cl(cli(p(ab|)))', 'doc(cl(cli(p(ab)), cli(p(|))))'],
    ['splitListItem:checkListItem', 'cl(cli(p(|)))', 'false'],
    ['splitListItem:checkListItem', 'cl(cli(p(a)), cli(p(|)))', 'false'],
    ['splitListItem:listItem', 'ol(li(p(a|b)))', 'doc(ol(li(p(a)), li(p(|b))))'],
    ['splitListItem:listItem', 'ol(li(p(a)), li(p(|)))', 'false'],
    ['splitListItemKeepMarks:listItem', 'ul(li(p(b[a|b])))', 'doc(ul(li(p(b[a])), li(p(b[|b]))))'],
    ['splitListItemKeepMarks:listItem', 'ul(li(p(b[ab|])))', 'doc(ul(li(p(b[ab])), li(p(|)))) +[bold]'],
    ['liftListItem:listItem', 'ul(li(p(|a)))', 'doc(p(|a))'],
    ['liftListItem:listItem', 'ul(li(p(|a)), li(p(b)))', 'doc(p(|a), ul(li(p(b))))'],
    ['liftListItem:listItem', 'ul(li(p(a)), li(p(|b)))', 'doc(ul(li(p(a))), p(|b))'],
    ['liftListItem:listItem', 'ul(li(p(a)), li(p(|b)), li(p(c)))', 'doc(ul(li(p(a))), p(|b), ul(li(p(c))))'],
    ['liftListItem:listItem', 'ul(li(p(a), ul(li(p(|b)))))', 'doc(ul(li(p(a)), li(p(|b))))'],
    ['liftListItem:listItem', 'ul(li(p(a), ul(li(p(|b)), li(p(c)))))', 'doc(ul(li(p(a)), li(p(|b), ul(li(p(c))))))'],
    ['liftListItem:listItem', 'ul(li(p(a), ul(li(p(b)), li(p(|c)))))', 'doc(ul(li(p(a), ul(li(p(b)))), li(p(|c))))'],
    ['liftListItem:listItem', 'ul(li(p(a), ul(li(p(b)), li(p(|c)), li(p(d)))))', 'doc(ul(li(p(a), ul(li(p(b)))), li(p(|c), ul(li(p(d))))))'],
    ['liftListItem:listItem', 'ul(li(p(a), ul(li(p(|b), ul(li(p(c)))))))', 'doc(ul(li(p(a)), li(p(|b), ul(li(p(c))))))'],
    ['liftListItem:listItem', 'ul(li(p(a), ul(li(p(b), ul(li(p(|c)))))))', 'doc(ul(li(p(a), ul(li(p(b)), li(p(|c))))))'],
    ['liftListItem:listItem', 'ul(li(p(<a)), li(p(b>)))', 'doc(p(<a), p(b>))'],
    ['liftListItem:listItem', 'ul(li(p(a)), li(p(<b)), li(p(c>)), li(p(d)))', 'doc(ul(li(p(a))), p(<b), p(c>), ul(li(p(d))))'],
    ['liftListItem:listItem', 'ul(li(p(a), ul(li(p(<b)), li(p(c>)))))', 'doc(ul(li(p(a)), li(p(<b)), li(p(c>))))'],
    ['liftListItem:listItem', 'ul(li(p(|a), p(b)))', 'doc(p(|a), p(b))'],
    ['liftListItem:listItem', 'ul(li(p(a), bq(p(|b))))', 'doc(p(a), bq(p(|b)))'],
    ['liftListItem:listItem', 'p(|a)', 'false'],
    ['liftListItem:listItem', 'bq(p(|a))', 'false'],
    ['liftListItem:listItem', 'bq(ul(li(p(|a))))', 'doc(bq(p(|a)))'],
    ['liftListItem:listItem', 'ul(li(p(a), ol(li(p(|b)))))', 'doc(ul(li(p(a)), li(p(|b))))'],
    ['liftListItem:checkListItem', 'cl(cli(p(|a)))', 'doc(p(|a))'],
    ['liftListItem:checkListItem', 'cl(cli(p(a), cl(cli(p(|b)))))', 'doc(cl(cli(p(a)), cli(p(|b))))'],
    ['liftListItem:checkListItem', 'cl(cli(p(a)), cli(p(|b)), cli(p(c)))', 'doc(cl(cli(p(a))), p(|b), cl(cli(p(c))))'],
    ['liftListItem:listItem', 'ul(li(p(a)), li(p(b|)))', 'doc(ul(li(p(a))), p(b|))'],
    ['sinkListItem:listItem', 'ul(li(p(|a)))', 'false'],
    ['sinkListItem:listItem', 'ul(li(p(a)), li(p(|b)))', 'doc(ul(li(p(a), ul(li(p(|b))))))'],
    ['sinkListItem:listItem', 'ul(li(p(a)), li(p(|b)), li(p(c)))', 'doc(ul(li(p(a), ul(li(p(|b)))), li(p(c))))'],
    ['sinkListItem:listItem', 'ul(li(p(a), ul(li(p(x)))), li(p(|b)))', 'doc(ul(li(p(a), ul(li(p(x)), li(p(|b))))))'],
    ['sinkListItem:listItem', 'ul(li(p(a)), li(p(<b)), li(p(c>)))', 'doc(ul(li(p(a), ul(li(p(<b)), li(p(c>))))))'],
    ['sinkListItem:listItem', 'ul(li(p(a)), li(p(b), p(|c)))', 'doc(ul(li(p(a), ul(li(p(b), p(|c))))))'],
    ['sinkListItem:listItem', 'ul(li(p(a), ul(li(p(x)), li(p(|y)))))', 'doc(ul(li(p(a), ul(li(p(x), ul(li(p(|y))))))))'],
    ['sinkListItem:listItem', 'ul(li(p(a), ul(li(p(|x)))))', 'false'],
    ['sinkListItem:listItem', 'ul(li(p(a)), li(p(|b), ul(li(p(c)))))', 'doc(ul(li(p(a), ul(li(p(|b), ul(li(p(c))))))))'],
    ['sinkListItem:listItem', 'p(|a)', 'false'],
    ['sinkListItem:listItem', 'ol(li(p(a)), li(p(|b)))', 'doc(ol(li(p(a), ol(li(p(|b))))))'],
    ['sinkListItem:checkListItem', 'cl(cli(p(a)), cli(p(|b)))', 'doc(cl(cli(p(a), cl(cli(p(|b))))))'],
    ['sinkListItem:listItem', 'ul(li(p(a)), li(p(|b))), ul(li(p(c)))', 'doc(ul(li(p(a), ul(li(p(|b))))), ul(li(p(c))))'],
    ['sinkListItem:listItem', 'ul(li(p(a)), li(p(b|)))', 'doc(ul(li(p(a), ul(li(p(b|))))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(|))), p(z)))', 'doc(ul(li(p(a)), li(p(|)), li(p(z))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(b), p(|))), p(z)))', 'doc(ul(li(p(a), ul(li(p(b)))), li(p(|)), li(p(z))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(|)))), li(p(c)))', 'doc(ul(li(p(a)), li(p(|)), li(p(c))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(b), ul(li(p(|)))))))', 'doc(ul(li(p(a), ul(li(p(b)), li(p(|))))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(x), ul(li(p(y)))), li(p(|)))))', 'doc(ul(li(p(a), ul(li(p(x), ul(li(p(y)))))), li(p(|))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(x)), li(p(|)))), li(p(c)), li(p(d)))', 'doc(ul(li(p(a), ul(li(p(x)))), li(p(|)), li(p(c)), li(p(d))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(b), p(|)))), li(p(c)))', 'doc(ul(li(p(a), ul(li(p(b)))), li(p(|)), li(p(c))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(b), p(|))), p(z)), li(p(c)))', 'doc(ul(li(p(a), ul(li(p(b)))), li(p(|)), li(p(z)), li(p(c))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(|))), p(z)), li(p(c)))', 'doc(ul(li(p(a)), li(p(|)), li(p(z)), li(p(c))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ol(li(p(|)))))', 'doc(ul(li(p(a)), li(p(|))))'],
    ['splitListItem:listItem', 'ul(li(p(a), ul(li(p(|)), li(p(b))), p(z)))', 'false'],
    ['splitListItem:listItem', 'bq(ul(li(p(a), ul(li(p(|))))))', 'doc(bq(ul(li(p(a)), li(p(|)))))']
];

describe('engine list commands against the ProseMirror behaviour', () => {
    it.each(CASES)('%s on %s', (command, input, expected) => {
        const { applied, state } = run(parseState(input), commandFor(command));

        expect(applied ? show(state) : 'false').toBe(expected);
    });

    it('leaves a valid document behind every case', () => {
        for (const [command, input] of CASES) {
            const { state } = run(parseState(input), commandFor(command));

            expect(() => state.doc.check(), `${command} on ${input}`).not.toThrow();
        }
    });
});

describe('engine list commands', () => {
    it('wraps paragraphs of a range into one list with an item each', () => {
        const state = run(parseState('p(<a), p(b), p(c>)'), wrapInList(bulletList)).state;

        expect(state.doc.childCount).toBe(1);
        expect(state.doc.firstChild!.type).toBe(bulletList);
        expect(state.doc.firstChild!.childCount).toBe(3);
        expect(state.doc.firstChild!.firstChild!.type).toBe(listItem);
    });

    it('creates the item type that goes with the list type', () => {
        expect(run(parseState('p(|a)'), wrapInList(checkList)).state.doc.firstChild!.firstChild!.type).toBe(checkListItem);
        expect(run(parseState('p(|a)'), wrapInList(orderedList)).state.doc.firstChild!.attrs['order']).toBe(1);
    });

    it('keeps the selection inside the text it was in', () => {
        const state = run(parseState('p(ab|cd)'), wrapInList(bulletList)).state;

        expect(state.selection.empty).toBe(true);
        expect(state.selection.$from.parent.textContent).toBe('abcd');
        expect(state.selection.$from.parentOffset).toBe(2);
    });

    it('answers without changing anything when called without dispatch', () => {
        const state = parseState('ul(li(p(a)), li(p(|b)))');

        expect(sinkListItem(listItem)(state)).toBe(true);
        expect(liftListItem(listItem)(state)).toBe(true);
        expect(splitListItem(listItem)(state)).toBe(true);
        expect(show(state)).toBe('doc(ul(li(p(a)), li(p(|b))))');
    });

    it('wrapRangeInList only reports when it is not given a transaction', () => {
        const state = parseState('p(|a)');
        const range = state.selection.$from.blockRange(state.selection.$to)!;

        expect(wrapRangeInList(null, range, bulletList)).toBe(true);

        const tr = state.tr;

        expect(wrapRangeInList(tr, range, bulletList)).toBe(true);
        expect(tr.doc.firstChild!.type).toBe(bulletList);
        expect(state.doc.firstChild!.type.name).toBe('paragraph');
    });

    it('does not copy the quirk ProseMirror has when an empty nested item has trailing content', () => {
        const state = run(parseState('ul(li(p(a), ul(li(p(x)), li(p(|))), p(z)))'), commandFor('splitListItem:listItem')).state;

        expect(show(state)).toBe('doc(ul(li(p(a), ul(li(p(x)))), li(p(|)), li(p(z))))');
    });

    it('refuses to sink the first item of a nested list', () => {
        expect(run(parseState('ul(li(p(a), ul(li(p(|x)))))'), sinkListItem(listItem)).applied).toBe(false);
    });
});
