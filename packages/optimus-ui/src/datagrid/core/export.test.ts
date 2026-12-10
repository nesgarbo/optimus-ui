import { describe, expect, it, vi } from 'vitest';
import { describeExportReady, exportPlugin, excelFormatOf, isSafeHref, rawText, readLimit, EXPORT_LIMIT, PRINT_LIMIT } from './export';
import { frozenPlugin } from './frozen';
import { groupPlugin } from './group';
import { parseCsv, readXlsx } from './io';
import { paginationPlugin } from './pagination';
import { createSelection } from './selection';
import { makeEditEngine } from './testing-edit';

const BOM = String.fromCodePoint(0xfeff);
const setup = (extra: Parameters<typeof makeEditEngine>[0] = [], options: Parameters<typeof makeEditEngine>[1] = {}, count = 6) => {
    const h = makeEditEngine([exportPlugin(), ...extra], options, count);
    return Object.assign(h, { api: h.engine.use('export')! });
};
const csvOf = (parts: readonly string[]) => parts.join('').replace(BOM, '');

describe('export: grouped rows', () => {
    it('HTML writes a group line (class g, its level) above its rows, and the title as a heading, as the original does', () => {
        const h = setup([groupPlugin({ defaultExpandedDepth: 1 })], { groupRowsBy: ['active'] });
        h.engine.registerColumn({ aggregate: 'sum', dataType: 'number', field: 'price' }, 2);
        const text = h.api.html({ fields: ['name', 'price'], title: 'Items' }).text;
        expect(text).toContain('<body><h1>Items</h1><table><thead><tr><th>name</th><th>price</th></tr></thead><tbody><tr class="g" data-level="0"><td>');
        expect(text).toMatch(/<tr data-level="1"><td>Item \d+<\/td><td class="n">/);
        expect(text).toContain('tr.g[data-level="15"] td:first-child{padding-inline-start:246px}');
    });

    it('writes a line for each group, as the original does: its value, then the aggregates, above its rows', () => {
        const h = setup([groupPlugin({ defaultExpandedDepth: 1 })], { groupRowsBy: ['active'] });
        h.engine.registerColumn({ aggregate: 'sum', dataType: 'number', field: 'price' }, 2);
        const lines = parseCsv(csvOf(h.api.csv({ fields: ['name', 'price'] }).parts));
        const isRow = (line: string[]) => /^Item /.test(line[0] ?? '');
        const groups = lines.slice(1).filter((line) => !isRow(line));
        expect(groups.map((line) => line[0]).sort()).toEqual(['false', 'true']);
        expect(lines.length).toBe(1 + groups.length + 6);
        // A group line holds the sum of the price of the rows that follow it, up to the next group line.
        const at = lines.findIndex((line, i) => i > 0 && !isRow(line));
        const below: string[][] = [];
        for (let i = at + 1; i < lines.length && isRow(lines[i] as string[]); i++) below.push(lines[i] as string[]);
        expect(below.length).toBeGreaterThan(0);
        expect(Number((lines[at] as string[])[1])).toBe(below.reduce((sum, line) => sum + Number(line[1]), 0));
        // The scope `all` is flat.
        expect(parseCsv(csvOf(h.api.csv({ fields: ['name', 'price'], scope: 'all' }).parts)).length).toBe(7);
        // Totals are rounded to 15 significant digits: 0.1 plus 0.2 is written as 0.3.
        h.engine.setData([
            { active: true, id: 1, name: 'Item 1', price: 0.1 },
            { active: true, id: 2, name: 'Item 2', price: 0.2 }
        ] as never);
        expect(parseCsv(csvOf(h.api.csv({ fields: ['name', 'price'] }).parts))[1]).toEqual(['true', '0.3']);
    });
});

describe('export: fields and headers', () => {
    it('exports the visible columns that hold data', () => {
        const h = setup();
        expect(h.api.fields({})).toEqual(['id', 'name', 'price', 'qty', 'active', 'due', 'note']);
        h.engine.setColumnsHidden(['qty'], true);
        expect(h.api.fields({})).not.toContain('qty');
    });

    it('a column opts out with exportable false', () => {
        const h = setup();
        h.engine.registerColumn({ exportable: false, field: 'note' }, 6);
        expect(h.api.fields({})).not.toContain('note');
    });

    it('a control column that holds no data stays out', () => {
        const h = setup();
        h.engine.registerColumn({ field: 'select', width: 40 }, 0);
        expect(h.api.fields({})).not.toContain('select');
    });

    it('fields gives an explicit list in order', () => {
        const h = setup();
        expect(h.api.fields({ fields: ['price', 'name'] })).toEqual(['price', 'name']);
    });

    it('with no columns declared the export takes the keys of the first row', () => {
        const h = setup();
        h.engine.columns.clear();
        expect([...h.api.fields({})].sort()).toEqual(['active', 'due', 'id', 'name', 'note', 'price', 'qty']);
    });

    it('heads a column by exportHeader, else its title, else its field', () => {
        const h = setup();
        h.engine.registerColumn({ exportHeader: 'Created on', field: 'due' }, 5);
        h.engine.registerColumn({ field: 'price', header: 'Price' }, 2);
        const header = parseCsv(csvOf(h.api.csv({ fields: ['due', 'price', 'name'] }).parts))[0];
        expect(header).toEqual(['Created on', 'Price', 'name']);
    });

    it('headerText field writes the field names', () => {
        const h = setup();
        h.engine.registerColumn({ field: 'price', header: 'Price' }, 2);
        expect(parseCsv(csvOf(h.api.csv({ fields: ['price'], headerText: 'field' }).parts))[0]).toEqual(['price']);
    });

    it('headers wins over every other source', () => {
        const h = setup();
        h.engine.registerColumn({ exportHeader: 'X', field: 'price', header: 'Price' }, 2);
        expect(parseCsv(csvOf(h.api.csv({ fields: ['price'], headerText: 'field', headers: { price: 'Price (USD)' } }).parts))[0]).toEqual(['Price (USD)']);
    });

    it('titleOf gives the title the UI knows', () => {
        const h = setup();
        expect(parseCsv(csvOf(h.api.csv({ fields: ['name'], titleOf: () => 'From the header' }).parts))[0]).toEqual(['From the header']);
    });
});

describe('export: scope', () => {
    it('view is every row after the sort and the filter, every page', () => {
        const h = setup([paginationPlugin({ paginator: true, rows: 2 })], {}, 7);
        h.engine.setSort([{ field: 'price', order: -1 }]);
        expect(h.api.rows('view').count).toBe(7);
        expect(h.api.rows('view').at(0)).toBe(6);
        h.engine.setFilters({ name: { matchMode: 'startsWith', value: 'Item 1' } });
        expect(h.api.rows('view').count).toBe(1);
    });

    it('page is the rows of the page on screen', () => {
        const h = setup([paginationPlugin({ paginator: true, rows: 2 })], {}, 7);
        h.engine.setPage(1);
        const rows = h.api.rows('page');
        expect(rows.count).toBe(2);
        expect([rows.at(0), rows.at(1)]).toEqual([2, 3]);
    });

    it('all is every row before the filters', () => {
        const h = setup();
        h.engine.setFilters({ name: { matchMode: 'equals', value: 'Item 1' } });
        expect(h.api.rows('all').count).toBe(6);
        expect(h.api.rows('view').count).toBe(1);
    });

    it('selection is the selected rows in view order, on any page', () => {
        const h = setup([paginationPlugin({ paginator: true, rows: 2 })], {}, 7);
        h.engine.setSelection(createSelection({ keys: [6, 2] }));
        h.engine.setPage(2);
        const rows = h.api.rows('selection');
        expect([rows.count, rows.at(0), rows.at(1)]).toEqual([2, 1, 5]);
    });

    it('selectionOnly is the same as scope selection', () => {
        const h = setup();
        h.engine.setSelection(createSelection({ keys: [3] }));
        expect(h.api.csv({ selectionOnly: true }).rows).toBe(1);
        expect(h.api.csv({ scope: 'selection' }).rows).toBe(1);
    });

    it('a cell range selection writes the cells a copy would write', () => {
        const h = setup();
        h.engine.setSelection({ ...createSelection(), ranges: [{ end: { field: 'price', rowKey: 3 }, start: { field: 'name', rowKey: 2 } }] });
        const out = parseCsv(csvOf(h.api.csv({ scope: 'selection' }).parts));
        expect(out).toEqual([
            ['name', 'price'],
            ['Item 2', '11'],
            ['Item 3', '12']
        ]);
    });

    it('the frozen copies of rows are not exported twice', () => {
        const h = setup([frozenPlugin()]);
        h.engine.use('frozen')?.setFrozen([2]);
        const rows = h.api.rows('view');
        expect(rows.count).toBe(6);
        expect(new Set(Array.from({ length: rows.count }, (_, i) => rows.at(i))).size).toBe(6);
    });
});

describe('export: CSV', () => {
    it('writes quoted cells with a byte order mark and a header row', () => {
        const h = setup();
        const result = h.api.csv({ fields: ['id', 'name'] });
        expect(result.parts[0]).toBe('﻿');
        expect(result.parts.join('').split('\n')[0]).toBe('﻿"id","name"');
        expect(result.rows).toBe(6);
        expect(result.fileName).toBe('download.csv');
    });

    it('bom false leaves out the byte order mark', () => {
        const h = setup();
        expect(h.api.csv({ bom: false }).parts[0]).not.toBe('﻿');
    });

    it('takes the file name and the separator', () => {
        const h = setup();
        const result = h.api.csv({ fields: ['id', 'name'], fileName: 'products', separator: ';' });
        expect(result.fileName).toBe('products.csv');
        expect(csvOf(result.parts).split('\n')[1]).toBe('"1";"Item 1"');
    });

    it('writes raw values by default: dates as ISO text, booleans and nulls', () => {
        const h = setup();
        const rows = parseCsv(csvOf(h.api.csv({ fields: ['due', 'active', 'note', 'price'] }).parts));
        expect(rows[1]).toEqual(['2024-01-01', 'true', '', '10']);
        expect(rows[2]).toEqual(['2024-01-02', 'false', 'note 2', '11']);
    });

    it('a date with a time of day is a full ISO text', () => {
        expect(rawText(new Date(Date.UTC(2024, 0, 1, 10, 30)))).toBe('2024-01-01T10:30:00.000Z');
        expect(rawText(new Date(NaN))).toBe('');
        expect(rawText({ a: 1 })).toBe('{"a":1}');
        expect(rawText(10n)).toBe('10');
    });

    it('formatted writes the text the grid shows', () => {
        const h = setup();
        h.engine.registerColumn({ field: 'price', valueFormatter: (v: unknown) => `$${String(v)}.00` }, 2);
        expect(parseCsv(csvOf(h.api.csv({ fields: ['price'], formatted: true }).parts))[1]).toEqual(['$10.00']);
        expect(parseCsv(csvOf(h.api.csv({ fields: ['price'] }).parts))[1]).toEqual(['10']);
    });

    it('neutralizes formulas and leaves a plain signed number', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: '=SUM(A1)', note: '-5' } : r.id === 2 ? { ...r, name: '@x', note: '-5+cmd' } : r));
        h.engine.setData(h.rows);
        const rows = parseCsv(csvOf(h.api.csv({ fields: ['name', 'note'] }).parts));
        expect(rows[1]).toEqual(["'=SUM(A1)", '-5']);
        expect(rows[2]).toEqual(["'@x", "'-5+cmd"]);
        expect(parseCsv(csvOf(h.api.csv({ fields: ['name'], formulaGuard: false }).parts))[1]).toEqual(['=SUM(A1)']);
        expect(parseCsv(csvOf(h.api.csv({ fields: ['name'] }).parts), { unguard: true })[1]).toEqual(['=SUM(A1)']);
    });

    it('the header row is quoted and guarded the same way', () => {
        const h = setup();
        expect(csvOf(h.api.csv({ fields: ['name'], headers: { name: '=bad' } }).parts).split('\n')[0]).toBe('"\'=bad"');
    });

    it('chunks the text in parts', () => {
        const h = setup([], {}, 25);
        expect([...h.api.csvChunks({ chunkRows: 10, fields: ['id'] })].length).toBe(4);
    });

    it('an empty scope writes only the header', () => {
        const h = setup();
        expect(h.api.csv({ fields: ['id'], scope: 'selection' }).rows).toBe(0);
    });

    it('survives a round trip through parseCsv with quotes, commas and line breaks', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: 'a, "b"\nc' } : r));
        h.engine.setData(h.rows);
        expect(parseCsv(csvOf(h.api.csv({ fields: ['name'] }).parts))[1]).toEqual(['a, "b"\nc']);
    });
});

describe('export: Excel', () => {
    it('describes the sheet with typed columns and formats', () => {
        const h = setup();
        h.engine.registerColumn({ dataType: 'number', exportFormat: '$#,##0.00', field: 'price', header: 'Price' }, 2);
        h.engine.registerColumn({ dataType: 'number', field: 'qty', format: { style: 'percent' } }, 3);
        const sheet = h.api.xlsxSheet({ fields: ['name', 'price', 'qty', 'due', 'active'], sheetName: 'Products' });
        expect(sheet.name).toBe('Products');
        expect(sheet.rowCount).toBe(6);
        expect(sheet.columns.map((c) => [c.field, c.type, c.format])).toEqual([
            ['name', 'string', undefined],
            ['price', 'number', '$#,##0.00'],
            ['qty', 'percent', '0%'],
            ['due', 'date', undefined],
            ['active', 'boolean', undefined]
        ]);
        expect(sheet.row(0).values).toEqual(['Item 1', 10, 0, new Date(2024, 0, 1), true]);
    });

    it('numbers stay numbers with or without formatted', () => {
        const h = setup();
        h.engine.registerColumn({ field: 'name', valueFormatter: (v: unknown) => `<${String(v)}>` }, 1);
        expect(h.api.xlsxSheet({ fields: ['price'], formatted: true }).row(0).values).toEqual([10]);
        expect(h.api.xlsxSheet({ fields: ['name'], formatted: true }).row(0).values).toEqual(['<Item 1>']);
        expect(h.api.xlsxSheet({ fields: ['name'] }).row(0).values).toEqual(['Item 1']);
    });

    it('the default sheet name is the file name and UTC is passed to the columns', () => {
        const h = setup();
        const sheet = h.api.xlsxSheet({ fields: ['due'], timeZone: 'UTC' });
        expect(sheet.name).toBe('download');
        expect(h.api.xlsxSheet({ fileName: 'products' }).name).toBe('products');
        expect(sheet.columns[0]?.utc).toBe(true);
    });

    it('totals adds a bold row: the label in the first column with no aggregate, the aggregates elsewhere', () => {
        const h = setup();
        h.engine.registerColumn({ aggregate: 'sum', dataType: 'number', field: 'price' }, 2);
        h.engine.registerColumn({ aggregate: 'avg', dataType: 'number', field: 'qty' }, 3);
        const sheet = h.api.xlsxSheet({ fields: ['name', 'price', 'qty'], totalLabel: 'Sum', totals: true });
        expect(sheet.rowCount).toBe(7);
        expect(sheet.row(6)).toEqual({ kind: 'total', level: 0, values: ['Sum', 75, 5] });
        expect(sheet.columns.map((c) => c.total)).toEqual([undefined, 'sum', 'avg']);
    });

    it('a column without an aggregate is not totalled and the label defaults to Total', () => {
        const h = setup();
        expect(h.api.xlsxSheet({ fields: ['name', 'price'], totals: true }).row(6).values).toEqual(['Total', null]);
    });

    it('writes a real workbook that reads back', async () => {
        const h = setup();
        const result = await h.api.xlsx({ fields: ['name', 'price', 'due', 'active'], fileName: 'book', sheetName: 'Items' });
        expect(result.fileName).toBe('book.xlsx');
        expect(result.rows).toBe(6);
        const back = await readXlsx(result.bytes);
        expect(back.sheet).toBe('Items');
        expect(back.rows[0]).toEqual({ active: true, due: new Date(2024, 0, 1), name: 'Item 1', price: 10 });
        expect(back.rows).toHaveLength(6);
    });

    it('a custom writer gets the sheet', async () => {
        const h = setup();
        const writer = vi.fn(async () => new Uint8Array([1, 2, 3]));
        const result = await h.api.xlsx({ fields: ['id'], writer });
        expect(writer).toHaveBeenCalledTimes(1);
        expect(result.bytes).toEqual(new Uint8Array([1, 2, 3]));
    });

    it('maps the Intl number formats to Excel formats', () => {
        expect(excelFormatOf({ style: 'currency', currency: 'USD' })).toBe('"$"#,##0.00');
        expect(excelFormatOf({ style: 'currency', currency: 'JPY' })).toBe('"¥"#,##0');
        expect(excelFormatOf({ style: 'currency', currency: 'CHF' })).toBe('"CHF"#,##0.00');
        expect(excelFormatOf({ style: 'percent', minimumFractionDigits: 1 })).toBe('0.0%');
        expect(excelFormatOf({ minimumFractionDigits: 2 })).toBe('0.00');
        expect(excelFormatOf({ maximumFractionDigits: 0, useGrouping: true })).toBe('#,##0');
        expect(excelFormatOf({ style: 'unit', unit: 'kilometer' })).toBeUndefined();
        expect(excelFormatOf({ notation: 'compact', style: 'decimal' })).toBeUndefined();
        expect(excelFormatOf({ month: 'short' })).toBeUndefined();
        expect(excelFormatOf(undefined)).toBeUndefined();
    });
});

describe('export: HTML and print', () => {
    it('writes a standalone document with a table', () => {
        const h = setup([], { locale: 'en-US' });
        const result = h.api.html({ fields: ['id', 'name'], fileName: 'products', title: 'Products' });
        expect(result.fileName).toBe('products.html');
        expect(result.rows).toBe(6);
        expect(result.text).toMatch(/^<!doctype html><html lang="en-US">/);
        expect(result.text).toContain('<title>Products</title>');
        expect(result.text).toContain('<th>id</th><th>name</th>');
        expect(result.text).toContain('<td class="n">1</td><td>Item 1</td>');
    });

    it('escapes the text of cells', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: '<script>x</script> & "q"' } : r));
        h.engine.setData(h.rows);
        const text = h.api.html({ fields: ['name'] }).text;
        expect(text).not.toContain('<script>');
        expect(text).toContain('&lt;script&gt;x&lt;/script&gt; &amp; &quot;q&quot;');
    });

    it('guards formulas as the CSV does', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: '=1+1' } : r));
        h.engine.setData(h.rows);
        expect(h.api.html({ fields: ['name'] }).text).toContain("<td>'=1+1</td>");
        expect(h.api.html({ fields: ['name'], formulaGuard: false }).text).toContain('<td>=1+1</td>');
    });

    it('the cell hook adds a class, a note and a link', () => {
        const h = setup();
        const text = h.api.html({
            cell: ({ field, value }) => (field === 'price' && (value as number) > 12 ? { class: 'high', note: 'Above 12' } : field === 'name' ? { href: `https://example.com/${String(value)}` } : null),
            fields: ['name', 'price']
        }).text;
        expect(text).toContain('<td><a href="https://example.com/Item 1">Item 1</a></td>');
        expect(text).toContain('<td class="n high" title="Above 12">13</td>');
    });

    it('only http, https and mailto addresses become links', () => {
        expect(isSafeHref('https://a.b')).toBe(true);
        expect(isSafeHref('HTTP://a.b')).toBe(true);
        expect(isSafeHref('mailto:a@b.c')).toBe(true);
        expect(isSafeHref('javascript:alert(1)')).toBe(false);
        expect(isSafeHref('  java\tscript:alert(1)')).toBe(false);
        expect(isSafeHref('data:text/html,x')).toBe(false);
        expect(isSafeHref('/relative')).toBe(false);
        const h = setup();
        const text = h.api.html({ cell: () => ({ href: 'javascript:alert(1)' }), fields: ['name'] }).text;
        expect(text).not.toContain('<a ');
    });

    it('htmlChunks yields chunks and returns the row count', () => {
        const h = setup([], {}, 4500);
        const generator = h.api.htmlChunks({ fields: ['id'] });
        let chunks = 0;
        for (;;) {
            const step = generator.next();
            if (step.done) {
                expect(step.value).toBe(4500);
                break;
            }
            chunks++;
        }
        expect(chunks).toBeGreaterThan(4);
    });

    it('printable builds the table to print with the header repeated', () => {
        const h = setup();
        const result = h.api.printable({ fields: ['id', 'name'], title: 'Items' } as never);
        expect(result.rows).toBe(6);
        expect(result.html).toContain('thead { display: table-header-group; }');
        expect(result.html).toContain('<h1>Items</h1>');
        expect(result.html).toContain('<td>Item 1</td>');
        expect(result.html).not.toContain('border:1px solid #d4d4d8');
        expect(h.api.printable({ fields: ['id'] }).html).not.toContain('<title>');
    });

    it('printing does not apply the formula guard', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: '=1+1' } : r));
        h.engine.setData(h.rows);
        expect(h.api.printable({ fields: ['name'] }).html).toContain('<td>=1+1</td>');
    });

    it('past printLimit it emits printRequest and prints nothing', () => {
        const h = setup();
        const request = vi.fn();
        h.engine.events.on('printRequest', request);
        h.api.setLimits({ printLimit: 3 });
        expect(h.api.printable({ fields: ['id'] })).toEqual({ html: '', rows: 0 });
        expect(request).toHaveBeenCalledWith({ columns: 1, limit: 3, rows: 6, scope: 'view' });
    });
});

describe('export: run, limits and exportFunction', () => {
    it('builds a blob with the file name, the format and the row count', async () => {
        const h = setup();
        const result = await h.api.run('csv', { fields: ['id'], fileName: 'ids' });
        expect(result).toMatchObject({ fileName: 'ids.csv', format: 'csv', rows: 6 });
        const text = await result?.blob.text();
        expect(text?.replace(BOM, '')).toBe('"id"\n"1"\n"2"\n"3"\n"4"\n"5"\n"6"');
        expect(result?.blob.type).toBe('text/csv;charset=utf-8;');
    });

    it('the csv blob keeps its byte order mark', async () => {
        const h = setup();
        const bytes = new Uint8Array(await (await h.api.run('csv', { fields: ['id'] }))!.blob.arrayBuffer());
        expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    });

    it('utf-16le writes UTF-16 with its mark', async () => {
        const h = setup();
        const bytes = new Uint8Array(await (await h.api.run('csv', { encoding: 'utf-16le', fields: ['id'] }))!.blob.arrayBuffer());
        expect([...bytes.slice(0, 2)]).toEqual([0xff, 0xfe]);
        expect(bytes[2]).toBe(0x22);
        expect(bytes[3]).toBe(0);
    });

    it('builds an xlsx and an html blob', async () => {
        const h = setup();
        const book = await h.api.run('xlsx', { fields: ['id'] });
        expect(book?.format).toBe('xlsx');
        expect(book?.blob.type).toContain('spreadsheetml');
        expect((await readXlsx(await book!.blob.arrayBuffer())).rows).toHaveLength(6);
        const page = await h.api.run('html', { fields: ['id'], title: 'T' });
        expect(page?.fileName).toBe('download.html');
        expect(await page?.blob.text()).toContain('<title>T</title>');
    });

    it('an empty scope resolves with null and builds nothing', async () => {
        const h = setup();
        expect(await h.api.run('csv', { scope: 'selection' })).toBeNull();
    });

    it('past exportLimit it emits exportRequest and builds nothing', async () => {
        const h = setup();
        const request = vi.fn();
        h.engine.events.on('exportRequest', request);
        h.api.setLimits({ exportLimit: 4 });
        expect(await h.api.run('csv')).toBeNull();
        expect(request).toHaveBeenCalledWith({ format: 'csv', limit: 4, options: {}, rows: 6, scope: 'view' });
    });

    it('a limit that is no number of zero or more keeps the default', () => {
        const h = setup();
        h.api.setLimits({ exportLimit: '' as never, printLimit: -1 });
        expect(h.api.getLimits()).toEqual({ exportLimit: EXPORT_LIMIT, printLimit: PRINT_LIMIT });
        expect([EXPORT_LIMIT, PRINT_LIMIT]).toEqual([1_000_000, 100_000]);
        expect(readLimit(0, 5)).toBe(0);
        expect(readLimit(12.7, 5)).toBe(12);
        expect(readLimit(NaN, 5)).toBe(5);
        expect(readLimit(undefined, 5)).toBe(5);
    });

    it('exportFunction gets the rows of the scope and the fields, and the export resolves with null', async () => {
        const h = setup();
        const exportFunction = vi.fn();
        expect(await h.api.run('csv', { exportFunction, fields: ['id', 'name'], scope: 'page' })).toBeNull();
        expect(exportFunction).toHaveBeenCalledTimes(1);
        const arg = exportFunction.mock.calls[0]?.[0];
        expect(arg.fields).toEqual(['id', 'name']);
        expect(arg.data).toHaveLength(6);
        expect(arg.data[0]).toMatchObject({ id: 1, name: 'Item 1' });
    });

    it('exportFunction is not called for an empty scope', async () => {
        const h = setup();
        const exportFunction = vi.fn();
        await h.api.run('csv', { exportFunction, scope: 'selection' });
        expect(exportFunction).not.toHaveBeenCalled();
    });

    it('announces that the file is ready', async () => {
        const h = setup();
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        await h.api.run('csv', { fileName: 'ids' });
        expect(spoken).toContain('ids.csv is ready, 6 rows');
    });

    it('data gives the row objects of the scope', () => {
        const h = setup();
        h.engine.setSort([{ field: 'price', order: -1 }]);
        const { data, fields } = h.api.data({ fields: ['id'] });
        expect((data[0] as { id: number }).id).toBe(6);
        expect(fields).toEqual(['id']);
    });

    it('the commands export.csv, export.xlsx and export.html run through executeCommand and the catalog', async () => {
        const h = setup();
        expect(h.engine.hasCommand('export.csv')).toBe(true);
        expect(h.engine.hasCommand('export.xlsx')).toBe(true);
        expect(h.engine.hasCommand('export.html')).toBe(true);
        const outcome = h.engine.invokeCommand('export.csv', { args: { fields: ['id'] } });
        expect(outcome.ran).toBe(true);
        await expect(outcome.result).resolves.toMatchObject({ format: 'csv', rows: 6 });
    });
});

describe('describeExportReady', () => {
    it('says the file is ready with the row count', () => {
        const labels = { exportReady: { one: '{file} is ready, {count} row', other: '{file} is ready, {count} rows' } } as never;
        expect(describeExportReady(labels, 'a.csv', 1)).toBe('a.csv is ready, 1 row');
        expect(describeExportReady(labels, 'a.csv', 2500, 'en-US')).toBe('a.csv is ready, 2,500 rows');
    });
});
