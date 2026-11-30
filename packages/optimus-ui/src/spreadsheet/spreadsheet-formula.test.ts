import { describe, expect, it } from 'vitest';
import type { SpreadsheetData } from '@openng/optimus-ui/types/spreadsheet';
import { formatNumber } from './spreadsheet-format';
import { Calculator, SheetError, shiftFormula } from './spreadsheet-formula';
import { rowsToWorkbook } from './spreadsheet-data';

const run = (rows: unknown[][], address: [number, number]) => {
    const book = rowsToWorkbook(rows);
    const sheet = book.sheets![book.sheetOrder![0]];

    return new Calculator(book).value(sheet, address[0], address[1]);
};

const formula = (f: string, rows: unknown[][] = [[1, 2, 3, 4]]) => run([...rows, [f]], [rows.length, 0]);

describe('formulas', () => {
    it('does arithmetic with the usual precedence', () => {
        expect(formula('=1+2*3')).toBe(7);
        expect(formula('=(1+2)*3')).toBe(9);
        expect(formula('=2^3^2')).toBe(64);
        expect(formula('=-2^2')).toBe(4);
        expect(formula('=50%')).toBe(0.5);
        expect(formula('="a"&"b"&1')).toBe('ab1');
    });

    it('reads cells and ranges', () => {
        expect(formula('=A1+D1')).toBe(5);
        expect(formula('=SUM(A1:D1)')).toBe(10);
        expect(formula('=AVERAGE(A1:D1)')).toBe(2.5);
        expect(formula('=MIN(A1:D1)+MAX(A1:D1)')).toBe(5);
        expect(formula('=COUNT(A1:D1, 9)')).toBe(5);
        expect(formula('=SUM($A$1:$B$1)')).toBe(3);
    });

    it('skips text in a range but not text given as an argument', () => {
        expect(formula('=SUM(A1:B1)', [['x', 2]])).toBe(2);
        expect(formula('=SUM("x")')).toEqual(new SheetError('#VALUE!'));
    });

    it('has logic and text functions', () => {
        expect(formula('=IF(A1>0,"yes","no")')).toBe('yes');
        expect(formula('=IF(A1>5,"yes")')).toBe(false);
        expect(formula('=AND(A1=1,B1=2)')).toBe(true);
        expect(formula('=OR(A1=9,B1=9)')).toBe(false);
        expect(formula('=IFERROR(1/0,"none")')).toBe('none');
        expect(formula('=UPPER("ab")&LEFT("hello",2)&RIGHT("hello",3)&MID("hello",2,2)&LEN("abc")')).toBe('ABhelloel3');
        expect(formula('=ROUND(2.345,2)')).toBe(2.35);
        expect(formula('=ROUND(-2.5,0)')).toBe(-3);
        expect(formula('=COUNTIF(A1:D1,">2")')).toBe(2);
        expect(formula('=SUMIF(A1:D1,">=2")')).toBe(9);
    });

    it('works across sheets', () => {
        const book: SpreadsheetData = {
            sheetOrder: ['a', 'b'],
            sheets: {
                a: { id: 'a', name: 'Data', cellData: { 0: { 0: { v: 41 } } } },
                b: { id: 'b', name: 'My Sheet', cellData: { 0: { 0: { f: '=Data!A1+1' }, 1: { f: "='My Sheet'!A1*2" }, 2: { f: '=Nope!A1' } } } }
            }
        };
        const calc = new Calculator(book);

        expect(calc.value(book.sheets!['b'], 0, 0)).toBe(42);
        expect(calc.value(book.sheets!['b'], 0, 1)).toBe(84);
        expect(calc.value(book.sheets!['b'], 0, 2)).toEqual(new SheetError('#REF!'));
    });

    it('reports errors', () => {
        expect(formula('=1/0')).toEqual(new SheetError('#DIV/0!'));
        expect(formula('=NOPE(1)')).toEqual(new SheetError('#NAME?'));
        expect(formula('=1+')).toEqual(new SheetError('#ERROR!'));
        expect(formula('=SQRT(-1)')).toEqual(new SheetError('#NUM!'));
        expect(formula('=A5+1', [[1]])).toBe(1);
        expect(formula('=1+A2', [[1], ['x']])).toEqual(new SheetError('#VALUE!'));
    });

    it('passes an error on through the cells that read it', () => {
        expect(run([['=1/0', '=A1+1', '=SUM(A1:B1)']], [0, 2])).toEqual(new SheetError('#DIV/0!'));
    });

    it('finds a circular reference', () => {
        expect(run([['=B1', '=A1']], [0, 0])).toEqual(new SheetError('#CIRC!'));
        expect(run([['=A1']], [0, 0])).toEqual(new SheetError('#CIRC!'));
    });

    it('moves the references of a copied formula', () => {
        expect(shiftFormula('=A1*B$2+$C3', 1, 1)).toBe('=B2*C$2+$C4');
        expect(shiftFormula('=SUM(A1:A3)&"A1"', 2, 0)).toBe('=SUM(A3:A5)&"A1"');
        expect(shiftFormula('=Data!A1', 1, 0)).toBe('=Data!A2');
        expect(shiftFormula('=A1', -1, 0)).toBe('=#REF!');
    });
});

describe('number formats', () => {
    it('writes numbers', () => {
        expect(formatNumber(1234.5, '#,##0.00', 'en-US')).toBe('1,234.50');
        expect(formatNumber(1234.5, '0', 'en-US')).toBe('1235');
        expect(formatNumber(0.256, '0.00%', 'en-US')).toBe('25.60%');
        expect(formatNumber(-3, '0.0', 'en-US')).toBe('-3.0');
        expect(formatNumber(1.5, '', 'en-US')).toBe('1.5');
        expect(formatNumber(0.1 + 0.2, '', 'en-US')).toBe('0.3');
        expect(formatNumber(1234.5, '#,##0.00 [$]', 'en-US')).toBe('1,234.50 $');
    });

    it('writes dates', () => {
        expect(formatNumber(45000, 'yyyy-mm-dd', 'en-US')).toBe('2023-03-15');
    });
});
