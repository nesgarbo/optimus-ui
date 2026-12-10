import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataGridExportResult } from '@openng/optimus-ui/types/datagrid';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { editingPlugin, exportPlugin, historyPlugin, searchPlugin } from './core';
import { DataGridHistory } from './datagrid-history';
import { DataGridRoot } from './datagrid-root';
import { DataGridModule, DataGridParts, DataGridUIModule } from './datagrid.module';

// The export button, the preset toolbar, the set filter and the search with the cells they mark, mounted the way a consumer writes them.

interface Row {
    id: number;
    name: string;
    status: string;
    price: number;
}

const STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];
const makeRows = (): Row[] => Array.from({ length: 9 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}`, price: i * 5, status: STATUSES[i % 3] as string }));

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts, DataGridUIModule],
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Items" [plugins]="plugins" [history]="history" [filterDelay]="0">
            <p-data-grid-toolbar-ui fileName="items" />
            <p-data-grid-export class="mine" format="csv" fileName="mine" [download]="false" (exported)="exported.push($event)">Save CSV</p-data-grid-export>
            <p-data-grid-set-filter-ui field="status" display="row" />
            <p-data-grid-table-container [style.height.px]="300" [style.width.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="120"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" aggregate="sum" [width]="80"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-footer-row />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template pDataGridStatusBarDef let-rowCount="rowCount" let-totalRecords="totalRecords"
                    ><span class="count">{{ rowCount }} of {{ totalRecords }}</span></ng-template
                >
            </p-data-grid-status-bar>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = signal<Row[]>(makeRows());
    readonly plugins = [editingPlugin(), historyPlugin(), exportPlugin(), searchPlugin()];
    readonly history = new DataGridHistory();
    readonly exported: DataGridExportResult[] = [];
}

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts],
    template: `
        <span id="early">{{ grid.engine.use('history') ? 'history' : 'none' }} {{ grid.canUndo() }}</span>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins"
            ><p-data-grid-table-container [style.height.px]="100"><p-data-grid-table /></p-data-grid-table-container
        ></p-data-grid-root>
    `
})
class EarlyHost {
    readonly rows = makeRows();
    readonly plugins = [editingPlugin(), historyPlugin()];
}

describe('DataGrid read before its inputs', () => {
    it('makes the engine again with the plugins when a part above the grid read it first', async () => {
        await TestBed.configureTestingModule({ imports: [EarlyHost, DataGridModule], providers: [provideZonelessChangeDetection()] }).compileComponents();
        const early = TestBed.createComponent(EarlyHost);
        document.body.appendChild(early.nativeElement);
        await early.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 60));
        await early.whenStable();
        expect(early.nativeElement.querySelector('#early').textContent.trim()).toBe('history false');
        early.destroy();
    });
});

describe('DataGrid export, toolbar, set filter and search', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 60));
        await fixture.whenStable();
    };

    beforeEach(async () => {
        if (!document.getElementById('dg-test-structure')) {
            const sheet = document.createElement('style');
            sheet.id = 'dg-test-structure';
            sheet.textContent =
                '[data-scope="datagrid"][data-part="thead-row"],[data-scope="datagrid"][data-part="row"]{display:grid;height:var(--px-data-grid-row-height,40px)}[data-scope="datagrid"][data-part="table-container"]{display:block;overflow:auto;position:relative}[data-scope="datagrid"][data-part="table"],[data-scope="datagrid"][data-part="tbody"],[data-scope="datagrid"][data-part="thead"]{display:block;position:relative}[data-scope="datagrid"][data-part="render-zone"]{position:absolute;top:0;left:0;right:0}[hidden]{display:none!important}';
            document.head.appendChild(sheet);
        }
        await TestBed.configureTestingModule({ imports: [Host, DataGridModule], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
        document.body.appendChild(fixture.nativeElement);
        await settle();
        root = fixture.nativeElement.querySelector('p-data-grid-root');
    });

    afterEach(() => fixture.destroy());

    it('draws the preset toolbar in the order of the original: search, spacer, columns, density, export, contributions', () => {
        const toolbar = root.querySelector('[data-part="toolbar-ui"]') as HTMLElement;
        expect(toolbar.getAttribute('data-preset')).toBe('primeone');
        expect(toolbar.className).toContain('p-data-grid-part-ui');
        const inner = toolbar.querySelector('[data-part="toolbar"]') as HTMLElement;
        expect(inner.getAttribute('role')).toBe('group');
        expect(inner.getAttribute('aria-label')).toBe('Grid tools, Items');
        const parts = Array.from(inner.children).map((child) => child.getAttribute('data-part'));
        expect(parts).toEqual(['filter-input-ui', 'toolbar-spacer', 'column-chooser-ui', 'density-ui', 'export-ui', 'contributions-ui']);
        expect(toolbar.querySelector('[data-part="filter-input"] input[type="search"]')?.getAttribute('aria-label')).toBe('Search');
        const buttons = Array.from(toolbar.querySelectorAll('[data-part="export"]')).map((el) => `${el.getAttribute('data-format')}:${el.textContent?.trim()}`);
        expect(buttons).toEqual(['csv:Export CSV', 'xlsx:Export Excel']);
        expect(toolbar.querySelectorAll('[data-part="density"] [role="button"]')).toHaveLength(3);
        expect(toolbar.querySelector('[data-part="column-toggle"] button')?.getAttribute('aria-haspopup')).toBe('dialog');
    });

    it('searches every column from the toolbar input', async () => {
        const input = root.querySelector('[data-part="filter-input"] input') as HTMLInputElement;
        input.value = 'Item 3';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await settle();
        expect(host.grid().getRowData(3)?.name).toBe('Item 3');
        expect(root.querySelectorAll('[data-part="row"]')).toHaveLength(1);
    });

    it('writes a CSV with the export part, hands it to (exported) and saves nothing with download off', async () => {
        const button = root.querySelector<HTMLElement>('.mine [data-part="export-button"]') as HTMLElement;
        expect(root.querySelector('.mine')?.getAttribute('data-format')).toBe('csv');
        button.click();
        await settle();
        expect(host.exported).toHaveLength(1);
        const [result] = host.exported;
        expect(result?.fileName).toBe('mine.csv');
        expect(result?.rows).toBe(9);
        expect(result?.format).toBe('csv');
        const text = await (result?.blob as Blob).text();
        expect(text).toContain('Item 1');
        expect(root.querySelector('.mine')?.hasAttribute('aria-busy')).toBe(false);
        expect(root.querySelector('[data-part="live-region"]')?.textContent).toContain('mine.csv is ready, 9 rows');
    });

    it('exports from code with the root methods', async () => {
        const csv = await host.grid().exportCSV({ fileName: 'code', fields: ['name'] });
        expect(csv?.fileName).toBe('code.csv');
        expect(await (csv?.blob as Blob).text()).toContain('Item 2');
        const html = await host.grid().exportHTML({ title: 'Items' });
        expect(await (html?.blob as Blob).text()).toContain('<title>Items</title>');
        const xlsx = await host.grid().exportXLSX({ fileName: 'book', totals: true });
        expect(xlsx?.format).toBe('xlsx');
    });

    it('lists the distinct values of a column with counts and applies a tick at once in row display', async () => {
        const filter = root.querySelector('[data-part="set-filter"]') as HTMLElement;
        expect(filter.getAttribute('data-field')).toBe('status');
        expect(filter.getAttribute('data-display')).toBe('row');
        const options = Array.from(filter.querySelectorAll('[role="option"]'));
        expect(options.map((o) => o.querySelector('[data-part="set-filter-option-text"]')?.textContent?.trim())).toEqual(['In Stock', 'Low Stock', 'Out of Stock']);
        expect(options.every((o) => o.getAttribute('aria-selected') === 'true')).toBe(true);
        expect(options[0]?.getAttribute('aria-setsize')).toBe('3');
        expect(options[1]?.getAttribute('aria-posinset')).toBe('2');
        (options[0] as HTMLElement).click();
        await settle();
        expect(host.grid().filtered()).toBe(true);
        const statuses = new Set(Array.from(root.querySelectorAll('[data-part="row"]')).map((row) => row.querySelector('[data-field="status"]')?.textContent?.trim()));
        expect(statuses).toEqual(new Set(['Low Stock', 'Out of Stock']));
        // totalRecords is what the grid holds before any filter, rowCount what the filter leaves.
        expect(root.querySelector('.count')?.textContent?.trim()).toBe('6 of 9');
        (root.querySelector('[data-part="set-filter-clear"]') as HTMLElement).click();
        await settle();
        expect(host.grid().filtered()).toBe(false);
    });

    it('draws the footer row as the original does: a Total label over the first columns, then one cell per column', async () => {
        const row = root.querySelector('[data-part="footer-row"]') as HTMLElement;
        const label = row.querySelector('[data-part="footer-cell"]') as HTMLElement;
        expect(label.className).toContain('p-data-grid-group-cell');
        expect(label.getAttribute('aria-colspan')).toBe('2');
        expect(label.getAttribute('data-field')).toBe('name');
        expect(label.querySelector('[data-part="group-label"]')?.textContent?.trim()).toBe('Total');
        const cells = Array.from(row.querySelectorAll('[data-part="cell"]'));
        expect(cells.map((cell) => cell.hasAttribute('data-skip'))).toEqual([true, true, false]);
        expect(cells[2]?.textContent?.trim()).toBe('180');
        expect(cells[2]?.getAttribute('data-align')).toBe('end');
        expect((cells[2] as HTMLElement).style.gridColumn).toMatch(/dg-l\d/);
    });

    it('marks the cells a search finds and the current one, and moves with next and previous', async () => {
        expect(host.grid().search('stock')).toBe(9);
        await settle();
        expect(root.querySelectorAll('[data-part="cell"][data-search-match]')).toHaveLength(9);
        expect(host.grid().searchState().count).toBe(9);
        host.grid().searchNext();
        await settle();
        expect(root.querySelectorAll('[data-part="cell"][data-search-current]')).toHaveLength(1);
        host.grid().clearSearch();
        await settle();
        expect(root.querySelectorAll('[data-part="cell"][data-search-match]')).toHaveLength(0);
    });

    it('has no current match after a search until next, and paints the matched text with the custom highlight', async () => {
        expect(host.grid().search('stock')).toBe(9);
        await settle();
        expect(host.grid().searchState().index).toBe(-1);
        expect(root.querySelectorAll('[data-part="cell"][data-search-current]')).toHaveLength(0);
        host.grid().searchNext();
        await settle();
        expect(host.grid().getActiveCell()).not.toBeNull();
        if ('highlights' in CSS) {
            const all = CSS.highlights.get('p-data-grid-search');
            const current = CSS.highlights.get('p-data-grid-search-current');
            expect(all?.size).toBe(8);
            expect(current?.size).toBe(1);
            expect([...(current as Highlight)][0]?.toString().toLowerCase()).toBe('stock');
        }
        host.grid().clearSearch();
        await settle();
        if ('highlights' in CSS) expect(CSS.highlights.get('p-data-grid-search')).toBeUndefined();
    });

    it('a shared history reports its steps as a signal', () => {
        expect(host.history.state().undo).toBe(0);
        expect(host.history.state.undo).toBe(0);
        host.history.push({ redo: () => undefined, undo: () => undefined });
        expect(host.history.state().undo).toBe(1);
        expect(host.history.state.redo).toBe(0);
    });
});
