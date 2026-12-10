import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataGridRowReorderEvent, DataGridSortMeta } from '@openng/optimus-ui/types/datagrid';
import { afterEach, describe, expect, it } from 'vitest';
import { rowDropPlugin } from './core';
import { DataGridRoot } from './datagrid-root';
import { DataGridModule } from './datagrid.module';

// What this protects: the header rows of column groups (a cell that covers several columns, row numbering of the header), the handle of
// a reorderable row (aria, disabled state with its reason, the keyboard move) and the move buttons.

interface Item {
    id: number;
    name: string;
    price: number;
}

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridModule],
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Items" [plugins]="plugins" [reorderableRows]="true" [sort]="sort()" (rowReorder)="moved.set($any($event))">
            <p-data-grid-table-container [style.height.px]="320" [style.width.px]="500">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="2">Handle and name</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell>Money</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="grip" [width]="60"><p-data-grid-thead-title>Grip</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            <p-data-grid-cell field="grip"><p-data-grid-row-reorder /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly plugins = [rowDropPlugin()];
    readonly rows = signal<Item[]>([
        { id: 1, name: 'Alpha', price: 10 },
        { id: 2, name: 'Beta', price: 20 },
        { id: 3, name: 'Gamma', price: 30 }
    ]);
    readonly sort = signal<DataGridSortMeta[]>([]);
    readonly moved = signal<DataGridRowReorderEvent | null>(null);
}

describe('DataGrid column groups and row handles', () => {
    let fixture: ComponentFixture<Host>;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 40));
        await fixture.whenStable();
    };
    const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));

    const mount = async () => {
        if (!document.getElementById('dg-test-header')) {
            const sheet = document.createElement('style');
            sheet.id = 'dg-test-header';
            sheet.textContent =
                '[data-scope="datagrid"][data-part="thead-row"],[data-scope="datagrid"][data-part="row"]{display:grid;height:var(--px-data-grid-row-height,40px)}[data-scope="datagrid"][data-part="table-container"]{display:block;overflow:auto;position:relative}[data-scope="datagrid"][data-part="table"],[data-scope="datagrid"][data-part="tbody"],[data-scope="datagrid"][data-part="thead"]{display:block;position:relative}[data-scope="datagrid"][data-part="render-zone"]{position:absolute;top:0;left:0;right:0}';
            document.head.appendChild(sheet);
        }
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        root = fixture.nativeElement.querySelector('p-data-grid-root') ?? fixture.nativeElement;
        await settle();
    };

    afterEach(() => TestBed.resetTestingModule());

    it('numbers the header rows and sizes each column group cell over the columns it covers', async () => {
        await mount();
        const rows = all('[data-part="thead-row"]');
        expect(rows.map((row) => row.getAttribute('aria-rowindex'))).toEqual(['1', '2']);
        const groups = all('[data-part="column-group-cell"]');
        expect(groups.map((cell) => cell.getAttribute('aria-colspan'))).toEqual(['2', '1']);
        expect(groups.map((cell) => cell.getAttribute('aria-colindex'))).toEqual(['1', '3']);
        expect(groups.every((cell) => cell.getAttribute('role') === 'columnheader' && cell.hasAttribute('data-placed'))).toBe(true);
        expect(groups[0]?.querySelector('[data-part="column-group-label"]')?.textContent).toBe('Handle and name');
        expect(groups[0]?.style.gridColumn).toMatch(/dg-l0 \/ span 2/);
        // The header holds two rows: the first body row is the third row of the grid, and the table counts both.
        expect(all('[data-part="row"]')[0]?.getAttribute('aria-rowindex')).toBe('3');
        expect(all('[data-part="table"]')[0]?.getAttribute('aria-rowcount')).toBe('5');
    });

    it('gives the row handle its aria and moves the row with Ctrl and Shift and an arrow key', async () => {
        await mount();
        const handles = all('[data-part="row-reorder"]');
        expect(handles.length).toBe(3);
        const first = handles[0] as HTMLElement;
        expect(first.getAttribute('role')).toBe('button');
        expect(first.getAttribute('tabindex')).toBe('-1');
        expect(first.getAttribute('aria-label')).toBe('Reorder row 1');
        expect(first.getAttribute('aria-keyshortcuts')).toContain('Control+Shift+ArrowUp');
        expect(first.hasAttribute('data-disabled')).toBe(false);
        first.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ctrlKey: true, key: 'ArrowDown', shiftKey: true }));
        await settle();
        const event = fixture.componentInstance.moved();
        expect(event?.dragIndex).toBe(0);
        expect(event?.dropIndex).toBe(1);
        expect((event?.value as Item[]).map((item) => item.id)).toEqual([2, 1, 3]);
    });

    it('disables the handle while the rows are sorted and says why', async () => {
        await mount();
        fixture.componentInstance.sort.set([{ field: 'name', order: 1 }]);
        await settle();
        const first = all('[data-part="row-reorder"]')[0] as HTMLElement;
        expect(first.getAttribute('data-reason')).toBe('sorted');
        expect(first.getAttribute('aria-disabled')).toBe('true');
        expect(first.hasAttribute('data-disabled')).toBe(true);
        expect(first.getAttribute('aria-label')).toContain('Reorder row 1');
        first.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ctrlKey: true, key: 'ArrowDown', shiftKey: true }));
        await settle();
        expect(fixture.componentInstance.moved()).toBeNull();
    });
});
