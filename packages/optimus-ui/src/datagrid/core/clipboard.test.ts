import { beforeEach, describe, expect, it, vi } from 'vitest';
import { copySelection, cutSelection, DEFAULT_COPY_LIMIT, forgetLastCopy, parseClipboardHtml, parseClipboardText, pasteClipboard, quoteClipboardCell, readClipboard, valuesOfLastCopy } from './clipboard';
import { editingPlugin } from './editing';
import { historyPlugin } from './history';
import { createSelection } from './selection';
import { makeEditEngine, type Item } from './testing-edit';

const range = (field1: string, key1: number, field2: string, key2: number) => ({ end: { field: field2, rowKey: key2 }, start: { field: field1, rowKey: key1 } });
const select = (h: ReturnType<typeof setup>, ...ranges: ReturnType<typeof range>[]) => h.engine.setSelection({ ...createSelection(), ranges });
const setup = (plugins: Parameters<typeof makeEditEngine>[0] = [editingPlugin({ mode: 'cell' })], options: Parameters<typeof makeEditEngine>[1] = {}) => makeEditEngine(plugins, options, 8);

beforeEach(() => forgetLastCopy());

describe('parseClipboardText', () => {
    it('reads tab separated rows', () => {
        expect(parseClipboardText('a\tb\nc\td')).toEqual([
            ['a', 'b'],
            ['c', 'd']
        ]);
    });

    it('reads both kinds of line ending and drops a trailing line break', () => {
        expect(parseClipboardText('a\tb\r\nc\td\r\n')).toEqual([
            ['a', 'b'],
            ['c', 'd']
        ]);
        expect(parseClipboardText('a\rb\r')).toEqual([['a'], ['b']]);
    });

    it('reads quoted values with tabs, line breaks and doubled quotes', () => {
        expect(parseClipboardText('"a\tb"\t"line1\nline2"\n"say ""hi"""\tx')).toEqual([
            ['a\tb', 'line1\nline2'],
            ['say "hi"', 'x']
        ]);
    });

    it('keeps empty cells', () => {
        expect(parseClipboardText('\t\nx\t')).toEqual([
            ['', ''],
            ['x', '']
        ]);
    });

    it('takes the guard quote off a formula-looking cell', () => {
        expect(parseClipboardText("'=1+1\t'hello")).toEqual([['=1+1', "'hello"]]);
    });

    it('reads a single value and an empty text', () => {
        expect(parseClipboardText('one')).toEqual([['one']]);
        expect(parseClipboardText('')).toEqual([]);
    });

    it('a quote in the middle of a bare value is kept', () => {
        expect(parseClipboardText('5" pipe\tb')).toEqual([['5" pipe', 'b']]);
    });
});

describe('parseClipboardHtml and readClipboard', () => {
    it('reads the cells of a table and keeps only their text', () => {
        const html = '<meta><table><tr><th>A</th><th>B</th></tr><tr><td>1 &amp; 2</td><td><b>bold</b> <script>alert(1)</script>text</td></tr></table>';
        expect(parseClipboardHtml(html)).toEqual([
            ['A', 'B'],
            ['1 & 2', 'bold text']
        ]);
    });

    it('reads line breaks inside a cell and decodes character references', () => {
        expect(parseClipboardHtml('<table><tr><td>a<br>b</td><td>&#65;&#x42;&nbsp;&lt;</td></tr></table>')).toEqual([['a\nb', 'AB <']]);
    });

    it('gives null where there is no table', () => {
        expect(parseClipboardHtml('<p>no table</p>')).toBeNull();
        expect(parseClipboardHtml('<table></table>')).toBeNull();
    });

    it('readClipboard prefers the text and falls back to the table', () => {
        expect(readClipboard({ html: '<table><tr><td>h</td></tr></table>', text: 'a\tb' })).toEqual([['a', 'b']]);
        expect(readClipboard({ html: '<table><tr><td>h</td></tr></table>', text: '  ' })).toEqual([['h']]);
        expect(readClipboard({ html: '<table><tr><td>h</td></tr></table>' })).toEqual([['h']]);
        expect(readClipboard({})).toEqual([]);
    });

    it('does not read a table out of attributes or scripts as cells', () => {
        expect(parseClipboardHtml('<table><tr><td onclick="x()" title="a&quot;b">v</td></tr></table>')).toEqual([['v']]);
    });
});

describe('copySelection', () => {
    it('copies a range as tab separated text and an HTML table', () => {
        const h = setup();
        select(h, range('name', 1, 'price', 2));
        const result = copySelection(h.engine);
        expect(result).toMatchObject({ cells: 4, columns: 2, rows: 2, text: 'Item 1\t10\nItem 2\t11' });
        expect(result?.html).toBe('<table><tr><td>Item 1</td><td>10</td></tr><tr><td>Item 2</td><td>11</td></tr></table>');
    });

    it('copies the text the cells show', () => {
        const h = setup();
        select(h, range('due', 1, 'active', 1));
        expect(copySelection(h.engine)?.text.split('\t')).toHaveLength(2);
    });

    it('starts with the visible column titles when asked', () => {
        const h = setup();
        select(h, range('name', 1, 'price', 1));
        const result = copySelection(h.engine, { headers: true });
        expect(result?.text).toBe('name\tprice\nItem 1\t10');
        expect(result?.html).toContain('<tr><th>name</th><th>price</th></tr>');
        expect(result?.rows).toBe(1);
    });

    it('hidden columns are left out', () => {
        const h = setup();
        h.engine.setColumnsHidden(['qty'], true);
        select(h, range('price', 1, 'active', 1));
        expect(copySelection(h.engine, { headers: true })?.text.split('\n')[0]).toBe('price\tactive');
    });

    it('quotes values with a tab, a line break or a quote and escapes the HTML', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: 'a\tb "c" <d>' } : r));
        h.engine.setData(h.rows);
        select(h, range('name', 1, 'name', 1));
        const result = copySelection(h.engine);
        expect(result?.text).toBe('"a\tb ""c"" <d>"');
        expect(result?.html).toBe('<table><tr><td>a\tb &quot;c&quot; &lt;d&gt;</td></tr></table>');
    });

    it('guards a value that would run as a formula', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: '=HYPERLINK("x")' } : r));
        h.engine.setData(h.rows);
        select(h, range('name', 1, 'name', 1));
        expect(copySelection(h.engine)?.text).toBe('"\'=HYPERLINK(""x"")"');
        expect(copySelection(h.engine, { formulaGuard: false })?.text).toBe('"=HYPERLINK(""x"")"');
    });

    it('a plain negative number is left as it is', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, price: -5 } : r));
        h.engine.setData(h.rows);
        select(h, range('price', 1, 'price', 1));
        expect(copySelection(h.engine)?.text).toBe('-5');
    });

    it('copies selected rows across every visible column when no cell range is selected', () => {
        const h = setup();
        h.engine.setSelection(createSelection({ keys: [2, 4] }));
        const result = copySelection(h.engine);
        expect(result?.rows).toBe(2);
        expect(result?.columns).toBe(7);
    });

    it('nothing selected copies nothing', () => {
        const h = setup();
        expect(copySelection(h.engine)).toBeNull();
    });

    it('ranges on the same rows go side by side', () => {
        const h = setup();
        select(h, range('price', 1, 'price', 2), range('name', 1, 'name', 2));
        expect(copySelection(h.engine)?.text).toBe('Item 1\t10\nItem 2\t11');
    });

    it('ranges on the same columns go one below the other', () => {
        const h = setup();
        select(h, range('name', 4, 'name', 4), range('name', 1, 'name', 2));
        expect(copySelection(h.engine)?.text).toBe('Item 1\nItem 2\nItem 4');
    });

    it('ranges that share neither rows nor columns are not copied and announced', () => {
        const h = setup();
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        select(h, range('name', 1, 'name', 1), range('price', 3, 'price', 3));
        expect(copySelection(h.engine)).toBeNull();
        expect(spoken).toContain('Nothing copied, the selected ranges share no rows or columns');
    });

    it('over the limit emits copyRequest and copies nothing', () => {
        const h = setup();
        const request = vi.fn();
        h.engine.events.on('copyRequest', request);
        select(h, range('name', 1, 'price', 5));
        expect(copySelection(h.engine, { limit: 5 })).toBeNull();
        expect(request).toHaveBeenCalledWith({ cells: 10, columns: 2, rows: 5 });
        expect(DEFAULT_COPY_LIMIT).toBe(100_000);
    });

    it('announces the count', () => {
        const h = setup();
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        select(h, range('name', 1, 'price', 2));
        copySelection(h.engine);
        expect(spoken).toContain('Copied 4 cells');
    });

    it('a range partly outside the view is let go', () => {
        const h = setup();
        select(h, range('name', 99, 'name', 100));
        expect(copySelection(h.engine)).toBeNull();
    });
});

describe('cutSelection', () => {
    it('copies and clears the editable cells as one change with the origin fill', () => {
        const h = setup();
        select(h, range('name', 1, 'price', 2));
        const result = cutSelection(h.engine);
        expect(result?.text).toBe('Item 1\t10\nItem 2\t11');
        expect(h.events).toHaveLength(1);
        expect(h.events[0]?.origin).toBe('fill');
        expect(h.events[0]?.changes).toHaveLength(4);
        expect(h.events[0]?.changes.every((c) => c.value === null)).toBe(true);
    });

    it('leaves columns that are not editable and rows a rule locks as they are', () => {
        const h = setup([editingPlugin({ cellEditable: (row: unknown) => (row as Item).id !== 2, mode: 'cell' })]);
        select(h, range('id', 1, 'name', 2));
        cutSelection(h.engine);
        expect(h.events[0]?.changes.map((c) => [c.key, c.field])).toEqual([[1, 'name']]);
    });

    it('without the editing plugin it copies and clears nothing', () => {
        const h = setup([]);
        select(h, range('name', 1, 'name', 1));
        expect(cutSelection(h.engine)?.text).toBe('Item 1');
        expect(h.events).toHaveLength(0);
    });

    it('over the limit clears nothing', () => {
        const h = setup();
        select(h, range('name', 1, 'price', 5));
        expect(cutSelection(h.engine, { limit: 3 })).toBeNull();
        expect(h.events).toHaveLength(0);
    });

    it('ranges that share nothing clear nothing', () => {
        const h = setup();
        select(h, range('name', 1, 'name', 1), range('price', 3, 'price', 3));
        cutSelection(h.engine);
        expect(h.events).toHaveLength(0);
    });

    it('a cut is one history step', () => {
        const h = setup([editingPlugin({ mode: 'cell' }), historyPlugin()]);
        select(h, range('name', 1, 'name', 3));
        cutSelection(h.engine);
        expect(h.engine.use('history')?.getState().undo).toBe(1);
        h.engine.use('history')?.undo();
        expect(h.rows.slice(0, 3).map((r) => r.name)).toEqual(['Item 1', 'Item 2', 'Item 3']);
    });
});

describe('pasteClipboard', () => {
    it('pastes at the active cell with the origin paste', () => {
        const h = setup();
        h.engine.focusCell(2, 'name');
        expect(pasteClipboard(h.engine, { text: 'A\t5\nB\t6' })).toBe(true);
        expect(h.events[0]?.origin).toBe('paste');
        expect(h.events[0]?.changes.map((c) => [c.key, c.field, c.value])).toEqual([
            [2, 'name', 'A'],
            [2, 'price', 5],
            [3, 'name', 'B'],
            [3, 'price', 6]
        ]);
    });

    it('pastes at the first cell of the selection when no cell is active', () => {
        const h = setup();
        select(h, range('price', 3, 'price', 3));
        pasteClipboard(h.engine, { text: '77' });
        expect(h.events[0]?.changes[0]).toMatchObject({ field: 'price', key: 3, value: 77 });
    });

    it('does nothing with no data or no target', () => {
        const h = setup();
        h.engine.focusCell(1, 'name');
        expect(pasteClipboard(h.engine, { text: '' })).toBe(false);
        const empty = setup();
        expect(pasteClipboard(empty.engine, { text: 'x' })).toBe(false);
    });

    it('reads an HTML table with no text beside it', () => {
        const h = setup();
        h.engine.focusCell(1, 'name');
        pasteClipboard(h.engine, { html: '<table><tr><td>X</td><td>9</td></tr></table>' });
        expect(h.events[0]?.changes.map((c) => c.value)).toEqual(['X', 9]);
    });

    it('without the editing plugin the rows still reach cellsPaste', () => {
        const h = setup([]);
        const seen = vi.fn();
        h.engine.events.on('cellsPaste', seen);
        h.engine.focusCell(1, 'name');
        expect(pasteClipboard(h.engine, { text: 'a\tb' })).toBe(true);
        expect(seen.mock.calls[0]?.[0]).toMatchObject({ rows: [['a', 'b']], target: { field: 'name', rowKey: 1 } });
        expect(h.events).toHaveLength(0);
    });

    it('a paste from a grid on the page keeps the typed values', () => {
        const source = setup();
        select(source, range('due', 1, 'due', 2));
        const copied = copySelection(source.engine)!;
        const target = setup();
        target.engine.focusCell(5, 'due');
        pasteClipboard(target.engine, { text: copied.text });
        expect(target.events[0]?.changes.map((c) => c.value)).toEqual([new Date(2024, 0, 1), new Date(2024, 0, 2)]);
        expect(valuesOfLastCopy(copied.text)).toEqual([[new Date(2024, 0, 1)], [new Date(2024, 0, 2)]]);
    });

    it('text changed after the copy is parsed as usual', () => {
        const source = setup();
        select(source, range('price', 1, 'price', 1));
        const copied = copySelection(source.engine)!;
        expect(valuesOfLastCopy(`${copied.text}0`)).toBeNull();
        expect(valuesOfLastCopy(copied.text)).toEqual([[10]]);
    });

    it('a pasted quote-guarded formula comes back as text', () => {
        const h = setup();
        h.engine.focusCell(1, 'name');
        pasteClipboard(h.engine, { text: "'=1+1" });
        expect(h.events[0]?.changes[0]?.value).toBe('=1+1');
    });

    it('a paste is announced once with the count', () => {
        const h = setup();
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        h.engine.focusCell(1, 'name');
        pasteClipboard(h.engine, { text: 'a\t1' });
        expect(spoken.filter((t) => t.startsWith('Pasted'))).toEqual(['Pasted 2 cells']);
    });

    it('adds the cells it could not take to the announcement', () => {
        const h = setup();
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        h.engine.focusCell(1, 'name');
        pasteClipboard(h.engine, { text: 'a\tnot a number' });
        expect(spoken).toContain('Pasted 1 cell, 1 not accepted');
    });
});

describe('quoteClipboardCell', () => {
    it('quotes only what needs it', () => {
        expect(quoteClipboardCell('plain')).toBe('plain');
        expect(quoteClipboardCell('a\tb')).toBe('"a\tb"');
        expect(quoteClipboardCell('a\nb')).toBe('"a\nb"');
        expect(quoteClipboardCell('say "x"')).toBe('"say ""x"""');
    });
});
