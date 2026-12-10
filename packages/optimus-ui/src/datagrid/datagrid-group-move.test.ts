import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { columnReorderPlugin, columnResizePlugin } from './core';
import { DATA_GRID_COLUMN_GROUP_CELL_CONTEXT } from './datagrid-context';
import { DataGridRoot } from './datagrid-root';
import { DataGridModule } from './datagrid.module';

// What this protects: the group cell provides DATA_GRID_COLUMN_GROUP_CELL_CONTEXT (the columns it spans), a resizer written in a group cell
// resizes those columns together (resizeColumnGroup and the keys), and a root whose `sort` model holds undefined still builds its engine.

interface Row {
    id: number;
    a: number;
    b: number;
    c: number;
    d: number;
}

const ROWS: Row[] = [{ id: 1, a: 1, b: 2, c: 3, d: 4 }];

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridModule],
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Groups" [plugins]="plugins" [reorderableColumns]="true" [resizableColumns]="true" columnResizeMode="expand" [(sort)]="sort">
            <p-data-grid-table-container [style.height.px]="200" [style.width.px]="700">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="2">Left<p-data-grid-column-resizer /></p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Right<p-data-grid-column-resizer /></p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="a" [width]="100"><p-data-grid-thead-title>A</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="b" [width]="100"><p-data-grid-thead-title>B</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="c" [width]="100"><p-data-grid-thead-title>C</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="d" [width]="100"><p-data-grid-thead-title>D</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows"><p-data-grid-cell field="a" /></p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = ROWS;
    readonly plugins = [columnReorderPlugin(), columnResizePlugin()];
    readonly sort = signal<undefined>(undefined);
}

describe('DataGrid column groups: move and resize', () => {
    let fixture: ComponentFixture<Host>;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 30));
        await fixture.whenStable();
    };
    const mount = async () => {
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        document.body.appendChild(fixture.nativeElement);
        root = fixture.nativeElement;
        await settle();
    };
    const groups = () => Array.from(root.querySelectorAll<HTMLElement>('[data-part="column-group-cell"]'));

    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('builds the engine when the sort model holds undefined', async () => {
        await mount();
        expect(groups()).toHaveLength(2);
    });

    it('provides the columns a group spans to the parts inside it', async () => {
        await mount();
        const left = fixture.debugElement.queryAll((node) => node.name === 'p-data-grid-column-group-cell')[0];
        const context = left?.injector.get(DATA_GRID_COLUMN_GROUP_CELL_CONTEXT);
        expect(context?.fields()).toEqual(['a', 'b']);
    });

    it('resizes the columns of a group together from code and from the resizer keys', async () => {
        await mount();
        const grid = fixture.componentInstance.grid();
        grid.resizeColumnGroup(['a', 'b'], 300);
        await settle();
        expect(grid.engine.getColumnWidth('a') + grid.engine.getColumnWidth('b')).toBeCloseTo(300, 0);
        expect(grid.engine.getColumnWidth('c')).toBe(100);
        const handle = groups()[0]?.querySelector<HTMLElement>('[data-part="column-resizer"]') as HTMLElement;
        expect(handle.getAttribute('aria-label')).toBe('Resize Left group');
        expect(handle.getAttribute('aria-valuenow')).toBe('300');
        handle.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }));
        await settle();
        expect(grid.engine.getColumnWidth('a') + grid.engine.getColumnWidth('b')).toBeCloseTo(308, 0);
    });

    it('moves a group as one block with the engine api', async () => {
        await mount();
        const grid = fixture.componentInstance.grid();
        expect(grid.engine.use('columnReorder')?.moveGroup(['a', 'b'], 2)).toBe(true);
        await settle();
        expect(Array.from(grid.engine.columns.visible())).toEqual(['c', 'd', 'a', 'b']);
    });
});
