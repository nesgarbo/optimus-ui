import { describe, expect, it } from 'vitest';
import type { XlsxColumn, XlsxRow, XlsxSheetInput } from '@openng/optimus-ui/types/datagrid';
import {
    columnLetter,
    crc32,
    csvLines,
    DATA_GRID_IMPORT_ERRORS,
    dateOfSerial,
    DataGridImportError,
    defaultCompressor,
    excelSerial,
    guardFormula,
    isFormulaText,
    parseCsv,
    readXlsx,
    readZipDirectory,
    readZipEntry,
    subtotalFunction,
    unguardFormula,
    utf16le,
    utf8,
    writeXlsx,
    writeXlsxWorkbook,
    writeZip
} from './io';

const sheet = (columns: XlsxColumn[], rows: unknown[][], extra: Partial<XlsxSheetInput> = {}): XlsxSheetInput => ({
    columns,
    name: 'Data',
    row: (i): XlsxRow => ({ kind: 'data', level: 0, values: rows[i] ?? [] }),
    rowCount: rows.length,
    ...extra
});
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const unzip = async (bytes: Uint8Array) => {
    const directory = readZipDirectory(bytes);
    const out: Record<string, string> = {};
    for (const [name, item] of directory) out[name] = text(await readZipEntry(bytes, item));
    return out;
};

describe('formula guard', () => {
    it('prefixes a cell that starts with = + - or @', () => {
        for (const value of ['=SUM(A1)', '+cmd', '-cmd', '@x', '=1+1', '-5+cmd']) expect(guardFormula(value)).toBe(`'${value}`);
    });

    it('leaves a plain signed number alone', () => {
        for (const value of ['-5', '+3.5', '-0.25', '5', '-1e3', '.5']) expect(guardFormula(value)).toBe(value);
    });

    it('catches a tab, a line break and the full width signs', () => {
        for (const value of ['\tx', '\nx', '\rx', '＝1', '＋1', '－1', '＠x']) expect(isFormulaText(value)).toBe(true);
    });

    it('catches a sign behind spaces, control characters and zero width characters', () => {
        for (const value of ['  =1', '\u0001=1', '​=1', ' -x', ' @a']) expect(isFormulaText(value)).toBe(true);
    });

    it('does not touch ordinary text', () => {
        for (const value of ['hello', '', 'a=b', '5-3', "'quoted"]) expect(guardFormula(value)).toBe(value);
    });

    it('can be turned off or replaced by a function', () => {
        expect(guardFormula('=1', false)).toBe('=1');
        expect(guardFormula('=1', (t, field) => `[${field}]${t}`, 'price')).toBe('[price]=1');
        expect(guardFormula('=1', true)).toBe("'=1");
    });

    it('unguard takes the quote off only where the guard put it', () => {
        expect(unguardFormula("'=1")).toBe('=1');
        expect(unguardFormula("'hello")).toBe("'hello");
        expect(unguardFormula('=1')).toBe('=1');
    });
});

describe('csvLines and parseCsv', () => {
    const rows = [
        ['a', '1'],
        ['b "q"', '2'],
        ['=c', '3']
    ];
    const input = { cell: (r: number, f: string) => (rows[r] as string[])[f === 'x' ? 0 : 1] as string, fields: ['x', 'y'], header: (f: string) => f.toUpperCase(), rowCount: rows.length };

    it('quotes every cell and doubles the quotes', () => {
        expect([...csvLines(input)].join('')).toBe('"X","Y"\n"a","1"\n"b ""q""","2"\n"\'=c","3"');
    });

    it('uses the separator and the guard option', () => {
        const out = [...csvLines({ ...input, formulaGuard: false, separator: ';' })].join('');
        expect(out).toBe('"X";"Y"\n"a";"1"\n"b ""q""";"2"\n"=c";"3"');
    });

    it('guards the header too', () => {
        expect([...csvLines({ ...input, header: () => '=bad' })][0]).toBe('"\'=bad","\'=bad"');
    });

    it('yields chunks of rows', () => {
        const chunks = [...csvLines({ ...input, chunkRows: 2 })];
        expect(chunks).toHaveLength(3);
        // The original writes no line end after the last row.
        expect(chunks.join('').split('\n')).toHaveLength(4);
    });

    it('writes only the header for no rows', () => {
        expect([...csvLines({ ...input, rowCount: 0 })]).toEqual(['"X","Y"']);
    });

    it('parseCsv reads what csvLines writes', () => {
        const csv = [...csvLines({ ...input, formulaGuard: false })].join('');
        expect(parseCsv(csv)).toEqual([
            ['X', 'Y'],
            ['a', '1'],
            ['b "q"', '2'],
            ['=c', '3']
        ]);
    });

    it('parseCsv unguard takes the quote off', () => {
        const csv = [...csvLines(input)].join('');
        expect(parseCsv(csv)[3]).toEqual(["'=c", '3']);
        expect(parseCsv(csv, { unguard: true })[3]).toEqual(['=c', '3']);
    });

    it('parseCsv reads bare cells, quoted cells with separators and line breaks, and the three line ends', () => {
        expect(parseCsv('a,b\r\n1,"x,y"\n"l1\nl2",z\r3,4')).toEqual([
            ['a', 'b'],
            ['1', 'x,y'],
            ['l1\nl2', 'z'],
            ['3', '4']
        ]);
    });

    it('parseCsv skips a byte order mark and takes a separator', () => {
        expect(parseCsv('﻿a;b\n1;2', ';')).toEqual([
            ['a', 'b'],
            ['1', '2']
        ]);
        expect(parseCsv('a|b', { separator: '|' })).toEqual([['a', 'b']]);
    });

    it('parseCsv keeps empty cells and a trailing separator', () => {
        expect(parseCsv('a,,c,\n,,')).toEqual([
            ['a', '', 'c', ''],
            ['', '', '']
        ]);
    });

    it('parseCsv of an empty text gives no rows and a final newline adds none', () => {
        expect(parseCsv('')).toEqual([]);
        expect(parseCsv('a,b\n')).toEqual([['a', 'b']]);
    });

    it('parseCsv refuses more cells than maxCells', () => {
        expect(() => parseCsv('a,b,c', { maxCells: 2 })).toThrow(DataGridImportError);
    });

    it('utf16le writes little endian code units', () => {
        expect([...utf16le('Aé')]).toEqual([0x41, 0, 0xe9, 0]);
        expect([...utf16le('A', true)]).toEqual([0xff, 0xfe, 0x41, 0]);
    });
});

describe('small helpers', () => {
    it('columnLetter counts like a spreadsheet', () => {
        expect([0, 1, 25, 26, 27, 51, 52, 701, 702].map(columnLetter)).toEqual(['A', 'B', 'Z', 'AA', 'AB', 'AZ', 'BA', 'ZZ', 'AAA']);
    });

    it('crc32 matches the standard check value and continues over chunks', () => {
        expect(crc32(utf8('123456789'))).toBe(0xcbf43926);
        expect(crc32(utf8('6789'), crc32(utf8('12345')))).toBe(0xcbf43926);
        expect(crc32(new Uint8Array(0))).toBe(0);
    });

    it('excelSerial counts days from 1899-12-30 as the wall clock shows them', () => {
        expect(excelSerial(new Date(2024, 0, 1))).toBe(45292);
        expect(excelSerial(new Date(2024, 0, 1, 12))).toBeCloseTo(45292.5, 6);
        expect(excelSerial(new Date(Date.UTC(2024, 0, 1)), true)).toBe(45292);
        expect(excelSerial(new Date(1900, 2, 1))).toBe(61);
    });

    it('dateOfSerial is the inverse', () => {
        expect(dateOfSerial(45292)).toEqual(new Date(2024, 0, 1));
        expect(dateOfSerial(45292.5)).toEqual(new Date(2024, 0, 1, 12));
    });

    it('subtotalFunction maps the aggregates', () => {
        expect(['sum', 'avg', 'count', 'min', 'max', 'first', 'last', null].map((a) => subtotalFunction(a as never))).toEqual([9, 1, 3, 5, 4, null, null, null]);
    });
});

describe('zip', () => {
    it('writes stored entries that read back with their CRC', async () => {
        const bytes = await writeZip([
            { chunks: [utf8('hello '), utf8('world')], name: 'a.txt' },
            { chunks: [], name: 'empty.txt' }
        ]);
        const out = await unzip(bytes);
        expect(out).toEqual({ 'a.txt': 'hello world', 'empty.txt': '' });
    });

    it('deflates with a compressor and reads back', async () => {
        const compress = defaultCompressor();
        expect(compress).toBeDefined();
        const big = utf8('abc'.repeat(5000));
        const bytes = await writeZip([{ chunks: [big], name: 'big.txt' }], compress);
        expect(bytes.length).toBeLessThan(big.length / 4);
        expect((await unzip(bytes))['big.txt']).toBe('abc'.repeat(5000));
    });

    it('accepts a custom compressor', async () => {
        const seen: number[] = [];
        const bytes = await writeZip([{ chunks: [utf8('xyz')], name: 'x' }], async (chunks) => {
            seen.push(chunks.length);
            return chunks[0] as Uint8Array;
        });
        expect(seen).toEqual([1]);
        expect(bytes.length).toBeGreaterThan(30);
    });

    it('gives the thread back between entries', async () => {
        let yields = 0;
        await writeZip(
            [
                { chunks: [utf8('a')], name: 'a' },
                { chunks: [utf8('b')], name: 'b' }
            ],
            undefined,
            new Date(),
            async () => void yields++
        );
        expect(yields).toBe(2);
    });

    it('refuses bytes that are not an archive', () => {
        expect(() => readZipDirectory(utf8('not a zip file at all, just text'))).toThrow(DataGridImportError);
    });

    it('refuses an entry that does not match its CRC', async () => {
        const bytes = await writeZip([{ chunks: [utf8('hello world')], name: 'a.txt' }]);
        const directory = readZipDirectory(bytes);
        const item = directory.get('a.txt')!;
        bytes[item.dataAt] = (bytes[item.dataAt] as number) ^ 0xff;
        await expect(readZipEntry(bytes, item)).rejects.toMatchObject({ code: DATA_GRID_IMPORT_ERRORS.damaged });
    });

    it('refuses an entry larger than the limit', async () => {
        const bytes = await writeZip([{ chunks: [utf8('hello world')], name: 'a.txt' }]);
        await expect(readZipEntry(bytes, readZipDirectory(bytes).get('a.txt')!, 5)).rejects.toMatchObject({ code: DATA_GRID_IMPORT_ERRORS.tooLarge });
    });
});

describe('writeXlsx', () => {
    const columns: XlsxColumn[] = [
        { field: 'name', title: 'Name', type: 'string' },
        { field: 'price', title: 'Price', type: 'number', total: 'sum' },
        { field: 'day', title: 'Day', type: 'date' },
        { field: 'ok', title: 'Ok', type: 'boolean' }
    ];
    const rows = [
        ['Ann & <Bob>', 12.5, new Date(2024, 0, 1), true],
        ['Cy', 7, new Date(2024, 0, 2), false]
    ];

    it('writes a workbook with the parts Excel needs', async () => {
        const files = await unzip(await writeXlsx(sheet(columns, rows)));
        expect(Object.keys(files).sort()).toEqual(['[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels', 'xl/sharedStrings.xml', 'xl/styles.xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']);
        expect(files['xl/workbook.xml']).toContain('<sheet name="Data" sheetId="1" r:id="rId1"/>');
    });

    it('keeps numbers numbers, dates dates and booleans booleans', async () => {
        const files = await unzip(await writeXlsx(sheet(columns, rows)));
        const xml = files['xl/worksheets/sheet1.xml'] as string;
        expect(xml).toContain('<c r="B2" s="');
        expect(xml).toMatch(/<c r="B2"[^>]*><v>12.5<\/v>/);
        expect(xml).toMatch(/<c r="C2"[^>]*><v>45292<\/v>/);
        expect(xml).toMatch(/<c r="D2"[^>]*t="b"><v>1<\/v>/);
        expect(xml).toMatch(/<c r="D3"[^>]*t="b"><v>0<\/v>/);
    });

    it('escapes text and shares strings', async () => {
        const files = await unzip(
            await writeXlsx(
                sheet(columns, [
                    ['a<b', 1, null, null],
                    ['a<b', 2, null, null]
                ])
            )
        );
        expect(files['xl/sharedStrings.xml']).toContain('a&lt;b');
        expect((files['xl/sharedStrings.xml'] as string).match(/a&lt;b/g)).toHaveLength(1);
        expect(files['xl/sharedStrings.xml']).toContain('uniqueCount="5"');
    });

    it('removes characters XML cannot hold', async () => {
        const files = await unzip(await writeXlsx(sheet(columns, [['a\u0001b', 1, null, null]])));
        expect(files['xl/sharedStrings.xml']).toContain('>ab<');
    });

    it('freezes and bolds the header row and sets the widths', async () => {
        const files = await unzip(await writeXlsx(sheet([{ ...columns[0]!, width: 30 }, columns[1]!], rows)));
        const xml = files['xl/worksheets/sheet1.xml'] as string;
        expect(xml).toContain('state="frozen"');
        expect(xml).toContain('width="30"');
        expect(files['xl/styles.xml']).toContain('<b/>');
        const withoutFreeze = await unzip(await writeXlsx(sheet(columns, rows, { freezeHeader: false })));
        expect(withoutFreeze['xl/worksheets/sheet1.xml']).not.toContain('state="frozen"');
    });

    it('writes whole numbers past 2^53, bigint values and long digit strings as text', async () => {
        const cols: XlsxColumn[] = [{ field: 'n', title: 'N', type: 'number' }];
        const files = await unzip(await writeXlsx(sheet(cols, [[2 ** 60], [12345678901234567890n], ['12345678901234567890'], [42]])));
        const strings = files['xl/sharedStrings.xml'] as string;
        expect(strings).toContain('1152921504606846976');
        expect(strings).toContain('12345678901234567890');
        expect(files['xl/worksheets/sheet1.xml']).toMatch(/<c r="A5"[^>]*><v>42<\/v>/);
    });

    it('a number format of the column becomes a style', async () => {
        const files = await unzip(await writeXlsx(sheet([{ field: 'p', format: '$#,##0.00', title: 'P', type: 'number' }], [[3]])));
        expect(files['xl/styles.xml']).toContain('formatCode="$#,##0.00"');
        expect(files['xl/styles.xml']).toContain('numFmtId="164"');
    });

    it('percent and date columns have their own formats', async () => {
        const files = await unzip(
            await writeXlsx(
                sheet(
                    [
                        { field: 'p', title: 'P', type: 'percent' },
                        { field: 'd', title: 'D', type: 'date' }
                    ],
                    [[0.25, new Date(2024, 0, 1)]]
                )
            )
        );
        expect(files['xl/styles.xml']).toContain('numFmtId="10"');
        expect(files['xl/styles.xml']).toContain('formatCode="yyyy-mm-dd"');
    });

    it('a totals row is bold and holds a SUBTOTAL over the rows above', async () => {
        const total: XlsxRow = { kind: 'total', level: 0, values: ['Total', 19.5, null, null] };
        const input = sheet(columns, rows, { row: (i) => (i === 2 ? total : { kind: 'data', level: 0, values: rows[i] ?? [] }), rowCount: 3 });
        const xml = (await unzip(await writeXlsx(input)))['xl/worksheets/sheet1.xml'] as string;
        expect(xml).toContain('<f>SUBTOTAL(9,B2:B3)</f><v>19.5</v>');
        expect(xml).toContain('<row r="4">');
    });

    it('rows of a level carry an outline level', async () => {
        const input = sheet(columns, rows, { row: (i) => ({ kind: i === 0 ? 'group' : 'data', level: i === 0 ? 0 : 2, values: rows[i] ?? [] }) });
        const xml = (await unzip(await writeXlsx(input)))['xl/worksheets/sheet1.xml'] as string;
        expect(xml).toContain('<row r="3" outlineLevel="2">');
        expect(xml).not.toContain('<row r="2" outlineLevel');
    });

    it('splits a sheet that passes the row limit and repeats the header', async () => {
        const many = Array.from({ length: 5 }, (_, i) => [`n${i}`, i, null, null]);
        const files = await unzip(await writeXlsx(sheet(columns, many, { maxRows: 2 })));
        expect(Object.keys(files).filter((n) => n.includes('worksheets/'))).toHaveLength(3);
        expect(files['xl/workbook.xml']).toContain('name="Data"');
        expect(files['xl/workbook.xml']).toContain('name="Data (2)"');
        expect(files['xl/workbook.xml']).toContain('name="Data (3)"');
        expect(files['xl/worksheets/sheet3.xml']).toContain('t="s"><v>0</v>');
    });

    it('a workbook of several sheets renames a repeated name and keeps the strings shared', async () => {
        const files = await unzip(await writeXlsxWorkbook([sheet(columns, rows), sheet(columns, rows)]));
        expect(files['xl/workbook.xml']).toContain('name="Data"');
        expect(files['xl/workbook.xml']).toContain('name="Data (2)"');
        expect((files['xl/sharedStrings.xml'] as string).match(/<t xml:space="preserve">Name<\/t>/g)).toHaveLength(1);
    });

    it('cleans a sheet name', async () => {
        const files = await unzip(await writeXlsx(sheet(columns, rows, { name: 'a/b:c?[x]*' })));
        expect(files['xl/workbook.xml']).toContain('name="a b c  x  "');
    });

    it('writes an empty sheet with just the header', async () => {
        const xml = (await unzip(await writeXlsx(sheet(columns, []))))['xl/worksheets/sheet1.xml'] as string;
        expect(xml).toContain('<row r="1">');
        expect(xml).not.toContain('<row r="2"');
    });

    it('gives the thread back between chunks', async () => {
        let yields = 0;
        const many = Array.from({ length: 10 }, (_, i) => [`n${i}`, i, null, null]);
        await writeXlsx(sheet(columns, many, { chunkRows: 3, yield: async () => void yields++ }));
        expect(yields).toBeGreaterThanOrEqual(3);
    });

    it('stores the archive when no compressor is given and compress is not available', async () => {
        const bytes = await writeXlsx(sheet(columns, rows, { compress: async (chunks) => chunks[0] as Uint8Array }));
        expect(bytes.length).toBeGreaterThan(100);
    });
});

const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const storedBook = () =>
    writeZip([
        { chunks: [utf8(`<workbook ${NS} xmlns:r="r"><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>`)], name: 'xl/workbook.xml' },
        { chunks: [utf8('<Relationships><Relationship Id="rId1" Target="worksheets/s.xml"/></Relationships>')], name: 'xl/_rels/workbook.xml.rels' },
        { chunks: [utf8(`<sst ${NS}><si><t>head</t></si><si><t>value</t></si></sst>`)], name: 'xl/sharedStrings.xml' },
        { chunks: [utf8(`<worksheet ${NS}><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c></row></sheetData></worksheet>`)], name: 'xl/worksheets/s.xml' }
    ]);

describe('readXlsx', () => {
    it('reads a workbook stored without compression', async () => {
        const result = await readXlsx(await storedBook());
        expect(result.rows).toEqual([{ head: 'value' }]);
    });

    const columns: XlsxColumn[] = [
        { field: 'name', title: 'Name', type: 'string' },
        { field: 'price', title: 'Price', type: 'number' },
        { field: 'day', title: 'Day', type: 'date' },
        { field: 'ok', title: 'Ok', type: 'boolean' }
    ];
    const rows = [
        ['Ann & <Bob>', 12.5, new Date(2024, 0, 1, 13, 30), true],
        ['Cy', 7, new Date(2024, 0, 2), false],
        [null, null, null, null],
        ['Dee', 1, null, true]
    ];
    const book = () => writeXlsx(sheet(columns, rows));

    it('reads back what the writer wrote, with types', async () => {
        const result = await readXlsx(await book());
        expect(result.sheet).toBe('Data');
        expect(result.sheets).toEqual(['Data']);
        expect(result.rows[0]).toEqual({ Day: new Date(2024, 0, 1, 13, 30), Name: 'Ann & <Bob>', Ok: true, Price: 12.5 });
        expect(result.rows[1]).toEqual({ Day: new Date(2024, 0, 2), Name: 'Cy', Ok: false, Price: 7 });
        expect(result.skipped).toBe(1);
        expect(result.rows).toHaveLength(3);
    });

    it('builds the columns from the header with their data types', async () => {
        const { columns: cols } = await readXlsx(await book());
        expect(cols).toEqual([
            { dataType: 'string', field: 'Name', header: 'Name' },
            { dataType: 'number', field: 'Price', header: 'Price' },
            { dataType: 'date', field: 'Day', header: 'Day' },
            { dataType: 'boolean', field: 'Ok', header: 'Ok' }
        ]);
    });

    it('header false keeps the first row as data and names columns by letter', async () => {
        const result = await readXlsx(await book(), { header: false });
        expect(result.columns.map((c) => c.field)).toEqual(['A', 'B', 'C', 'D']);
        expect(result.rows[0]).toMatchObject({ A: 'Name', B: 'Price' });
        expect(result.rows).toHaveLength(4);
    });

    it('takes an ArrayBuffer or an object with arrayBuffer', async () => {
        const bytes = await book();
        const copy = bytes.slice().buffer;
        expect((await readXlsx(copy)).rows).toHaveLength(3);
        expect((await readXlsx({ arrayBuffer: async () => copy })).rows).toHaveLength(3);
    });

    it('picks a sheet by name or by index', async () => {
        const bytes = await writeXlsxWorkbook([sheet(columns, rows, { name: 'One' }), sheet([{ field: 'x', title: 'X', type: 'string' }], [['hi']], { name: 'Two' })]);
        expect((await readXlsx(bytes, { sheet: 'Two' })).rows).toEqual([{ X: 'hi' }]);
        expect((await readXlsx(bytes, { sheet: 1 })).sheet).toBe('Two');
        expect((await readXlsx(bytes)).sheets).toEqual(['One', 'Two']);
        await expect(readXlsx(bytes, { sheet: 'Nope' })).rejects.toBeInstanceOf(DataGridImportError);
    });

    it('limits the rows read', async () => {
        const result = await readXlsx(await book(), { maxRows: 1 });
        expect(result.rows).toHaveLength(1);
    });

    it('names blank and repeated headers', async () => {
        const bytes = await writeXlsx(
            sheet(
                [
                    { field: 'a', title: 'Same', type: 'string' },
                    { field: 'b', title: 'Same', type: 'string' },
                    { field: 'c', title: '', type: 'string' }
                ],
                [['1', '2', '3']]
            )
        );
        const result = await readXlsx(bytes);
        expect(result.columns.map((c) => c.field)).toEqual(['Same', 'Same (2)', 'C']);
        expect(result.rows[0]).toEqual({ C: '3', Same: '1', 'Same (2)': '2' });
    });

    it('refuses a corrupt deflate stream', async () => {
        const bytes = await writeXlsx(sheet(columns, rows, { compress: async (chunks) => chunks[0] as Uint8Array }));
        await expect(readXlsx(bytes)).rejects.toMatchObject({ code: DATA_GRID_IMPORT_ERRORS.notWorkbook });
    });

    it('refuses bytes that are not a workbook', async () => {
        await expect(readXlsx(utf8('plain text, no archive here at all'))).rejects.toMatchObject({ code: DATA_GRID_IMPORT_ERRORS.notWorkbook, name: 'DataGridImportError' });
    });

    it('refuses an archive without a workbook', async () => {
        const bytes = await writeZip([{ chunks: [utf8('x')], name: 'a.txt' }]);
        await expect(readXlsx(bytes)).rejects.toBeInstanceOf(DataGridImportError);
    });

    it('refuses a damaged entry', async () => {
        const bytes = await storedBook();
        const item = readZipDirectory(bytes).get('xl/sharedStrings.xml')!;
        bytes[item.dataAt + 12] = (bytes[item.dataAt + 12] as number) ^ 0x01;
        await expect(readXlsx(bytes)).rejects.toMatchObject({ code: DATA_GRID_IMPORT_ERRORS.damaged });
    });

    it('refuses a file that unpacks past maxBytes', async () => {
        await expect(readXlsx(await book(), { maxBytes: 100 })).rejects.toMatchObject({ code: DATA_GRID_IMPORT_ERRORS.tooLarge });
    });

    it('refuses a sheet with more cells than maxCells', async () => {
        await expect(readXlsx(await book(), { maxCells: 3 })).rejects.toMatchObject({ code: DATA_GRID_IMPORT_ERRORS.tooLarge });
    });

    it('stops when the signal is aborted', async () => {
        await expect(readXlsx(await book(), { signal: { aborted: true } })).rejects.toMatchObject({ code: DATA_GRID_IMPORT_ERRORS.aborted });
    });

    it('the error names its code in the message', () => {
        const error = new DataGridImportError(DATA_GRID_IMPORT_ERRORS.tooLarge, 'maxCells');
        expect(error.message).toContain('DataGrid error 31');
        expect(error.message).toContain('maxCells');
    });

    it('reads inline strings, shared strings with rich text and entities from another writer', async () => {
        const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
        const bytes = await writeZip([
            { chunks: [utf8('<workbook ' + ns + ' xmlns:r="r"><sheets><sheet name="S &amp; T" sheetId="1" r:id="rId1"/></sheets></workbook>')], name: 'xl/workbook.xml' },
            { chunks: [utf8('<Relationships><Relationship Id="rId1" Target="worksheets/s.xml"/></Relationships>')], name: 'xl/_rels/workbook.xml.rels' },
            { chunks: [utf8('<sst ' + ns + '><si><r><t>Rich </t></r><r><t>text &#65;</t></r></si></sst>')], name: 'xl/sharedStrings.xml' },
            { chunks: [utf8('<styleSheet ' + ns + '><numFmts><numFmt numFmtId="170" formatCode="dd/mm/yyyy"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="170"/><xf numFmtId="14"/></cellXfs></styleSheet>')], name: 'xl/styles.xml' },
            {
                chunks: [
                    utf8(
                        '<worksheet ' +
                            ns +
                            '><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>in</t></is></c></row><row r="2"><c r="A2" s="1"><v>45292</v></c><c r="B2" s="2"><v>45293</v></c><c r="C2" t="str"><v>f</v></c></row></sheetData></worksheet>'
                    )
                ],
                name: 'xl/worksheets/s.xml'
            }
        ]);
        const result = await readXlsx(bytes);
        expect(result.sheet).toBe('S & T');
        expect(result.columns.map((c) => c.field)).toEqual(['Rich text A', 'B', 'in']);
        expect(result.rows[0]).toEqual({ B: new Date(2024, 0, 2), 'Rich text A': new Date(2024, 0, 1), in: 'f' });
    });
});
