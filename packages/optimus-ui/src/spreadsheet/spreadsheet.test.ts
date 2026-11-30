import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SpreadsheetData } from '@openng/optimus-ui/types/spreadsheet';
import { Spreadsheet } from './spreadsheet';
import { rowsToWorkbook } from './spreadsheet-data';

@Component({
    standalone: true,
    imports: [Spreadsheet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-spreadsheet
        [(value)]="value"
        locale="en-US"
        [readonly]="locked()"
        (created)="created = created + 1"
        (changed)="changes.push($event.data)"
        (touch)="touched = touched + 1"
        style="display: block; position: relative; width: 900px; height: 420px"
    />`
})
class Host {
    readonly sheet = viewChild.required(Spreadsheet);
    readonly value = signal<SpreadsheetData | null>(
        rowsToWorkbook([
            ['Item', 'Price', 'Qty', 'Total'],
            ['Pen', 1.5, 4, '=B2*C2'],
            ['Book', 12, 2, '=B3*C3'],
            ['', '', 'Sum', '=SUM(D2:D3)']
        ])
    );
    readonly locked = signal(false);
    created = 0;
    touched = 0;
    changes: SpreadsheetData[] = [];
}

@Component({
    standalone: true,
    imports: [Spreadsheet, FormField],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-spreadsheet [formField]="f.book" style="display: block; width: 700px; height: 360px" />`
})
class FormHost {
    readonly sheet = viewChild.required(Spreadsheet);
    readonly model = signal<{ book: SpreadsheetData | null }>({ book: rowsToWorkbook([['Name', 'Ada']]) });
    f = form(this.model);
}

describe('Spreadsheet', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;

    const root = () => fixture.nativeElement as HTMLElement;
    const sheet = () => host.sheet();
    const grid = () => root().querySelector<HTMLElement>('[role=grid]')!;
    const cell = (address: string) => {
        const [, letters, digits] = /^([A-Z]+)(\d+)$/.exec(address)!;
        const col = letters.charCodeAt(0) - 65;

        return [...root().querySelectorAll<HTMLElement>('[role=gridcell]')].find((c) => c.getAttribute('aria-colindex') === String(col + 1) && c.getAttribute('aria-rowindex') === digits)!;
    };
    const key = async (k: string, init: KeyboardEventInit = {}) => {
        grid().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
        await fixture.whenStable();
    };
    const settle = async (ms = 250) => {
        await fixture.whenStable();
        await new Promise((r) => setTimeout(r, ms));
        await fixture.whenStable();
    };
    const type = async (text: string) => {
        const input = root().querySelector<HTMLInputElement>('input.p-spreadsheet-editor')!;

        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        await fixture.whenStable();
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [Host, FormHost], providers: [provideZonelessChangeDetection()] }).compileComponents();

        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
        document.body.appendChild(fixture.nativeElement);
        await fixture.whenStable();
    });

    it('starts, draws the sheet and says so', () => {
        expect(sheet().ready()).toBe(true);
        expect(host.created).toBe(1);
        expect(grid()).not.toBeNull();
        expect(cell('A2').textContent).toBe('Pen');
        expect(cell('D4').textContent).toBe('30');
    });

    it('shows the workbook it is given, with the results of its formulas', () => {
        expect(sheet().getCell('A2')).toBe('Pen');
        expect(sheet().getCell('B3')).toBe(12);
        expect(sheet().getCell('D2')).toBe(6);
        expect(sheet().getCell('D3')).toBe(24);
        expect(sheet().getCell('D4')).toBe(30);
    });

    it('recalculates when a cell changes, and puts the new workbook in the value after a moment', async () => {
        sheet().setCell('C2', 10);

        expect(sheet().getCell('D4')).toBe(39);
        expect(sheet().getCell('D2')).toBe(15);

        await settle();

        const book = host.value()!;
        const rows = book.sheets![book.sheetOrder![0]].cellData!;

        expect(host.changes.length).toBeGreaterThan(0);
        expect(rows[1][2]).toMatchObject({ v: 10 });
        expect(rows[1][3]).toMatchObject({ f: '=B2*C2', v: 15 });
    });

    it('writes a formula from a string that starts with =', () => {
        sheet().setCell('F1', '=SUM(B2:B3)');

        expect(sheet().getCell('F1')).toBe(13.5);
    });

    it('opens another workbook when the value is replaced, and does not hand it back as a change', async () => {
        const before = host.changes.length;

        host.value.set(rowsToWorkbook([['Replaced', 42]]));
        await settle();

        expect(sheet().getCell('A1')).toBe('Replaced');
        expect(sheet().getCell('B1')).toBe(42);
        expect(cell('A1').textContent).toBe('Replaced');
        expect(host.changes).toHaveLength(before);
    });

    it('opens a blank workbook for null', async () => {
        host.value.set(null);
        await settle();

        expect(sheet().getCell('A1')).toBeNull();
        expect(grid().querySelectorAll('[role=gridcell]').length).toBeGreaterThan(50);
    });

    it('reads and writes tables of rows, and gives CSV', () => {
        expect(sheet().getRows('A1:B3')).toEqual([
            ['Item', 'Price'],
            ['Pen', 1.5],
            ['Book', 12]
        ]);

        sheet().setRows(
            [
                ['x', 1],
                ['y', '=I1*10']
            ],
            'H1'
        );

        expect(sheet().getCell('I2')).toBe(10);
        expect(sheet().getRows('H1:I2')).toEqual([
            ['x', 1],
            ['y', 10]
        ]);

        const csv = sheet().toCsv().split('\n');

        expect(csv[0]).toBe('Item,Price,Qty,Total,,,,x,1');
        expect(csv[1]).toBe('Pen,1.5,4,6,,,,y,10');
    });

    it('reads CSV in', () => {
        sheet().fromCsv('a,b\n1,"2,5"', 'A6');

        expect(sheet().getRows('A6:B7')).toEqual([
            ['a', 'b'],
            [1, '2,5']
        ]);
    });

    it('moves with the arrow keys and edits with the keyboard', async () => {
        await key('ArrowDown');
        await key('ArrowRight');
        await key('ArrowRight');
        await key('x');
        await type('7');

        expect(sheet().getCell('C2')).toBe(7);
        expect(sheet().getCell('D2')).toBe(10.5);
        // Enter after the edit moves down.
        expect(root().querySelector('.p-spreadsheet-address')!.textContent).toBe('C3');
    });

    it('shows the formula of the active cell in the formula bar, and clears with Delete', async () => {
        await key('ArrowDown');
        await key('ArrowRight');
        await key('ArrowRight');
        await key('ArrowRight');

        const bar = root().querySelector<HTMLInputElement>('.p-spreadsheet-formula-input')!;

        expect(bar.value).toBe('=B2*C2');
        expect(root().querySelector('.p-spreadsheet-address')!.textContent).toBe('D2');

        await key('Delete');

        expect(sheet().getCell('D2')).toBeNull();
        expect(sheet().getCell('D4')).toBe(24);
    });

    it('undoes and redoes', async () => {
        sheet().setCell('B2', 100);
        expect(sheet().getCell('D2')).toBe(400);

        await key('z', { ctrlKey: true });
        expect(sheet().getCell('D2')).toBe(6);

        await key('y', { ctrlKey: true });
        expect(sheet().getCell('D2')).toBe(400);
    });

    it('formats the selection', async () => {
        await key('ArrowDown');
        await key('b', { ctrlKey: true });

        expect(cell('A2').style.fontWeight).toBe('700');

        const book = sheet().getSnapshot();

        expect(book.sheets![book.sheetOrder![0]].cellData![1][0].s).toMatchObject({ bl: 1 });

        sheet().setStyle('bl', false);
        await fixture.whenStable();
        expect(cell('A2').style.fontWeight).toBe('');
    });

    it('applies a number format', async () => {
        await key('ArrowDown');
        await key('ArrowRight');
        sheet().setFormat('0.00');
        await fixture.whenStable();

        expect(cell('B2').textContent).toBe('1.50');
        expect(cell('B3').textContent).toBe('12');
    });

    it('copies a formula down, moving its references', async () => {
        await key('ArrowDown');
        await key('ArrowRight');
        await key('ArrowRight');
        await key('ArrowRight');
        await key('ArrowDown', { shiftKey: true });
        await key('d', { ctrlKey: true });

        const book = sheet().getSnapshot();

        expect(book.sheets![book.sheetOrder![0]].cellData![2][3].f).toBe('=B2*C2'.replace('2', '3').replace('2', '3'));
    });

    it('pastes tab separated text, and copies a range', async () => {
        const data = new DataTransfer();

        data.setData('text/plain', 'a\tb\n1\t2');
        grid().dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
        await fixture.whenStable();

        expect(sheet().getRows('A1:B2')).toEqual([
            ['a', 'b'],
            [1, 2]
        ]);

        const out = new DataTransfer();

        grid().dispatchEvent(new ClipboardEvent('copy', { clipboardData: out, bubbles: true, cancelable: true }));

        expect(out.getData('text/plain')).toBe('a\tb\n1\t2');
    });

    it('has tabs for the sheets, and adds one', async () => {
        const tabs = () => [...root().querySelectorAll('[role=tab]')];

        expect(tabs()).toHaveLength(1);

        sheet().addSheet();
        await fixture.whenStable();

        expect(tabs()).toHaveLength(2);
        expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
        expect(cell('A1').textContent).toBe('');

        sheet().setCell('A1', 'second', 1);
        sheet().selectSheet(sheet().getSnapshot().sheetOrder![0]);
        await fixture.whenStable();

        expect(cell('A1').textContent).toBe('Item');
    });

    it('resizes a column by dragging its edge, and undoes it', async () => {
        const handle = root().querySelector<HTMLElement>('.p-spreadsheet-resize-column')!;
        const before = parseFloat(cell('A1').style.width);

        handle.dispatchEvent(new MouseEvent('mousedown', { clientX: 100, bubbles: true, cancelable: true }));
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 160 }));
        window.dispatchEvent(new MouseEvent('mouseup'));
        await fixture.whenStable();

        expect(parseFloat(cell('A1').style.width)).toBe(before + 60);
        expect(sheet().getSnapshot().sheets![sheet().getSnapshot().sheetOrder![0]].columnData![0].w).toBe(before + 60);

        await key('z', { ctrlKey: true });
        expect(parseFloat(cell('A1').style.width)).toBe(before);
    });

    it('resizes a row', async () => {
        const handle = root().querySelector<HTMLElement>('.p-spreadsheet-resize-row')!;

        handle.dispatchEvent(new MouseEvent('mousedown', { clientY: 50, bubbles: true, cancelable: true }));
        window.dispatchEvent(new MouseEvent('mousemove', { clientY: 76 }));
        window.dispatchEvent(new MouseEvent('mouseup'));
        await fixture.whenStable();

        expect(cell('A1').style.height).toBe('50px');
        expect(cell('A2').style.top).toBe('50px');
    });

    it('merges cells, draws them as one, and splits them again', async () => {
        await key('ArrowRight', { shiftKey: true });
        await key('ArrowDown', { shiftKey: true });
        sheet().toggleMerge();
        await fixture.whenStable();

        expect(cell('B1')).toBeUndefined();
        expect(cell('A2')).toBeUndefined();
        expect(cell('A1').style.width).toBe('200px');
        expect(cell('A1').style.height).toBe('48px');
        expect(sheet().getCell('B1')).toBeNull();
        expect(cell('A1').textContent).toBe('Item');

        // Moving down from the merged cell passes its edge.
        await key('ArrowDown');
        expect(root().querySelector('.p-spreadsheet-address')!.textContent).toBe('A3');

        await key('ArrowUp');
        sheet().toggleMerge();
        await fixture.whenStable();
        expect(cell('B1')).toBeDefined();
    });

    it('sorts the data by a column, moving formulas with their rows', async () => {
        sheet().sortBy(1, true);
        await fixture.whenStable();

        // The row of titles stays, and Book (12) goes above Pen (1.5).
        expect(sheet().getRows('A1:A3')).toEqual([['Item'], ['Book'], ['Pen']]);
        expect(sheet().getRows('D2:D3')).toEqual([[24], [6]]);

        const book = sheet().getSnapshot();

        expect(book.sheets![book.sheetOrder![0]].cellData![1][3].f).toBe('=B2*C2');
    });

    it('filters rows, from the drop-down of a column', async () => {
        sheet().setRows([['Item'], ['Pen'], ['Book'], ['Pen']], 'F1');
        await key('ArrowRight');
        sheet().toggleFilter();
        await fixture.whenStable();

        const buttons = root().querySelectorAll<HTMLButtonElement>('.p-spreadsheet-filter-button button');

        expect(buttons.length).toBeGreaterThan(0);

        buttons[0].click();
        await fixture.whenStable();

        const boxes = [...root().querySelectorAll<HTMLInputElement>('.p-spreadsheet-filter-value input')];

        // Book, Pen and the blank cell under them.
        expect(boxes).toHaveLength(3);

        boxes[0].click();
        await fixture.whenStable();

        // The first value in order is Book: hidden rows have no height.
        expect(cell('A3')).toBeUndefined();
        expect(cell('A2').textContent).toBe('Pen');

        root().querySelectorAll<HTMLButtonElement>('.p-spreadsheet-filter-actions button')[2].click();
        await fixture.whenStable();
        expect(cell('A3')).toBeDefined();

        sheet().toggleFilter();
        await fixture.whenStable();
        expect(root().querySelector('.p-spreadsheet-filter-button')).toBeNull();
    });

    it('draws a chart from a range, keeps it in the workbook and removes it', async () => {
        const id = sheet().addChart('bar', 'A1:B3');

        expect(id).toBe('chart-1');
        await settle(100);

        const figure = () => root().querySelector('[role=figure]');

        expect(figure()).not.toBeNull();
        await vi.waitFor(() => expect(figure()!.querySelector('svg')).not.toBeNull(), { timeout: 5000 });

        const book = sheet().getSnapshot();

        expect(book.sheets![book.sheetOrder![0]].charts![0]).toMatchObject({ type: 'bar', range: 'A1:B3' });

        sheet().removeChart(id!);
        await fixture.whenStable();
        expect(figure()).toBeNull();
        expect(sheet().addChart('bar', 'A1:A3')).toBeNull();
    });

    it('draws only the rows and columns in view', () => {
        expect(sheet().getRows().length).toBe(4);
        expect(grid().querySelectorAll('[role=gridcell]').length).toBeLessThan(26 * 100);
    });

    it('can be read and not changed', async () => {
        host.locked.set(true);
        await settle(50);

        expect(grid().getAttribute('aria-readonly')).toBe('true');

        await key('Delete');
        expect(sheet().getCell('A1')).toBe('Item');

        sheet().setCell('A1', 'nope');
        expect(sheet().getCell('A1')).toBe('Item');
    });

    it('is a field of a signal form', async () => {
        const f = TestBed.createComponent(FormHost);

        document.body.appendChild(f.nativeElement);
        await f.whenStable();

        expect(f.componentInstance.sheet().getCell('B1')).toBe('Ada');

        f.componentInstance.sheet().setCell('B1', 'Grace');
        await settle(400);

        const book = f.componentInstance.model().book!;

        expect(book.sheets![book.sheetOrder![0]].cellData![0][1]).toMatchObject({ v: 'Grace' });
    });
});
