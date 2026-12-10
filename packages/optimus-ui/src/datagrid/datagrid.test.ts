import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataGridFilterMeta, DataGridPluginEntry, DataGridSelection, DataGridSortMeta } from '@openng/optimus-ui/types/datagrid';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_SELECTION, frozenPlugin, paginationPlugin } from './core';
import { DATA_GRID_DEFAULTS, provideDataGridDefaults, provideDataGridPlugins } from './datagrid-context';
import { DataGridRoot } from './datagrid-root';
import { DataGridModule, DataGridParts } from './datagrid.module';

// The grid is mounted the way a consumer writes it: root, table container, header cells with sort, a body that draws one cell for each
// column. What this protects: the DOM contract of the parts (data-part, roles, aria, data attributes), the window of rows in view,
// the models bound with two-way bindings, the keyboard, and what the inputs and methods of a missing plugin do.

interface Row {
    id: number;
    name: string;
    group: string;
    price: number;
}

function makeRows(count: number): Row[] {
    return Array.from({ length: count }, (_, i) => ({ group: i % 2 === 0 ? 'even' : 'odd', id: i + 1, name: `Item ${String(i + 1).padStart(4, '0')}`, price: ((i * 37) % 100) + 1 }));
}

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts],
    template: `
        <p-data-grid-root
            [data]="rows()"
            dataKey="id"
            ariaLabel="Items"
            [plugins]="plugins"
            [selectionMode]="mode()"
            [paginator]="paginator()"
            [globalFilter]="search()"
            [(sort)]="sort"
            [(filters)]="filters"
            [(selection)]="selection"
            [(page)]="page"
            [(rows)]="size"
            (ready)="ready.set(ready() + 1)"
            (rowClick)="clicks.set(clicks() + 1)"
        >
            <p-data-grid-table-container [style.height.px]="height()" [style.width.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="80">
                                <p-data-grid-sort><p-data-grid-thead-title>Id</p-data-grid-thead-title><p-data-grid-sort-priority /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="160">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100" frozen="end">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = signal<Row[]>(makeRows(50));
    readonly plugins = [paginationPlugin(), frozenPlugin()];
    readonly mode = signal<'single' | 'multiple' | null>(null);
    readonly paginator = signal(false);
    readonly search = signal('');
    readonly sort = signal<DataGridSortMeta[]>([]);
    readonly filters = signal<DataGridFilterMeta>({});
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly page = signal(0);
    readonly size = signal(10);
    readonly height = signal(240);
    readonly ready = signal(0);
    readonly clicks = signal(0);
}

describe('DataGrid', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 30));
        await fixture.whenStable();
    };
    const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
    const bodyRows = () => all('[data-part="row"]');
    const names = () => bodyRows().map((row) => row.querySelector('[data-field="name"]')?.textContent?.trim());

    beforeEach(async () => {
        // The structure sheet of the grid is not loaded in a test: rows are grids of the height the root asks for, as the sheet says.
        if (!document.getElementById('dg-test-structure')) {
            const sheet = document.createElement('style');
            sheet.id = 'dg-test-structure';
            sheet.textContent =
                '[data-scope="datagrid"][data-part="thead-row"],[data-scope="datagrid"][data-part="row"]{display:grid;height:var(--px-data-grid-row-height,40px)}[data-scope="datagrid"][data-part="table-container"]{display:block;overflow:auto;position:relative}[data-scope="datagrid"][data-part="table"],[data-scope="datagrid"][data-part="tbody"],[data-scope="datagrid"][data-part="thead"]{display:block;position:relative}[data-scope="datagrid"][data-part="render-zone"]{position:absolute;top:0;left:0;right:0}';
            document.head.appendChild(sheet);
        }
        await TestBed.configureTestingModule({ imports: [Host, DataGridModule], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
        root = fixture.nativeElement.querySelector('p-data-grid-root') ?? fixture.nativeElement;
        await settle();
        root = fixture.nativeElement.querySelector('p-data-grid-root');
    });

    afterEach(() => {
        fixture.destroy();
        vi.restoreAllMocks();
    });

    describe('root and parts', () => {
        it('renders the parts with data-scope, data-part, roles and the classes of the contract', () => {
            expect(root.getAttribute('data-part')).toBe('root');
            expect(root.className).toContain('p-data-grid');
            expect(root.className).not.toContain('p-component');
            for (const part of ['table-container', 'table', 'thead', 'thead-row', 'thead-cell', 'tbody', 'spacer', 'render-zone', 'row', 'cell']) {
                const element = root.querySelector(`[data-scope="datagrid"][data-part="${part}"]`);
                expect(element, part).not.toBeNull();
                expect(element?.className, part).toContain(`p-data-grid-${part}`);
            }
            expect(root.querySelector('[data-part="table"]')?.getAttribute('role')).toBe('grid');
            expect(root.querySelector('[data-part="thead-cell"]')?.getAttribute('role')).toBe('columnheader');
            expect(root.querySelector('[data-part="cell"]')?.getAttribute('role')).toBe('gridcell');
            expect(root.querySelector('[data-part="live-region"]')?.getAttribute('role')).toBe('status');
            expect(root.querySelector('[data-part="alert-region"]')?.getAttribute('role')).toBe('alert');
        });

        it('writes aria-rowcount, aria-colcount, aria-rowindex and the key and index of each row', () => {
            const table = root.querySelector('[data-part="table"]') as HTMLElement;
            expect(table.getAttribute('aria-rowcount')).toBe('51');
            expect(table.getAttribute('aria-colcount')).toBe('3');
            expect(table.getAttribute('aria-label')).toBe('Items');
            const first = bodyRows()[0] as HTMLElement;
            expect(first.getAttribute('aria-rowindex')).toBe('2');
            expect(first.dataset['index']).toBe('0');
            expect(first.dataset['key']).toBe('1');
        });

        it('prints the field of a cell with no content of its own, formatted', () => {
            expect(names()[0]).toBe('Item 0001');
            expect(bodyRows()[0]?.querySelector('[data-field="price"]')?.textContent?.trim()).toBe('1');
        });

        it('registers a column for each header cell and orders them as the header cells are', () => {
            expect(host.grid().engine.columns.visible()).toEqual(['id', 'name', 'price'].filter((f) => f !== 'price').concat(['price']));
            expect(root.querySelector('[data-part="thead-cell"][data-field="price"]')?.getAttribute('data-frozen')).toBe('end');
        });

        it('keeps the header cells in the order of the columns while one is hidden, a restored state included', async () => {
            const heads = () => all('[data-part="thead-cell"]').map((cell) => cell.getAttribute('data-field'));
            host.grid().applyState({
                columns: [
                    { field: 'id', frozen: false, hidden: false, position: 0, width: 80 },
                    { field: 'name', frozen: 'start', hidden: false, position: 1, width: 160 },
                    { field: 'price', frozen: 'end', hidden: true, position: 2, width: 100 }
                ],
                version: 2
            });
            await settle();
            // The hidden cell has no column index: it stays right after the cell that came before it, as in the original.
            expect(heads()).toEqual(['name', 'price', 'id']);
        });

        it('lays rows out as a grid with named column lines and one render window', () => {
            const zone = root.querySelector('[data-part="render-zone"]') as HTMLElement;
            const row = root.querySelector('[data-part="row"]') as HTMLElement;
            expect(row.style.getPropertyValue('--px-data-grid-row-tracks')).toContain('[dg-l0]');
            expect(row.style.gridTemplateColumns).toContain('[dg-spacer]');
            expect(zone.style.getPropertyValue('--px-data-grid-col-name')).toBe('dg-l1');
            expect(zone.style.getPropertyValue('--px-data-grid-show-name')).toBe('visible');
            // The structure sheet makes the row a grid, as in the original: no inline display, no inline height for fixed rows.
            expect(row.style.display).toBe('');
            expect(row.style.height).toBe('');
        });

        it('emits ready once after the first draw', () => {
            expect(host.ready()).toBe(1);
        });

        it('exposes the grid as pDataGrid and its engine methods', () => {
            const grid = host.grid();
            expect(grid.getRowData(2)?.name).toBe('Item 0002');
            expect(grid.getViewIndex(3)).toBe(2);
            expect(grid.titleOf('name')).toBe('Name');
            expect(grid.renderedColumns()).toEqual(['id', 'name', 'price']);
        });
    });

    describe('virtualization', () => {
        it('draws only the rows in view', async () => {
            host.rows.set(makeRows(100_000));
            await settle();
            const spacer = root.querySelector('[data-part="spacer"]') as HTMLElement;
            expect(parseFloat(spacer.style.height)).toBe(4_000_000);
            expect(bodyRows().length).toBeLessThan(30);
            expect(bodyRows().length).toBeGreaterThan(3);
        });

        it('moves the window with the scroll and keeps the row under the right key', async () => {
            host.rows.set(makeRows(100_000));
            await settle();
            const container = root.querySelector('[data-part="table-container"]') as HTMLElement;
            container.scrollTop = 40 * 5000;
            container.dispatchEvent(new Event('scroll'));
            await settle();
            const indexes = bodyRows().map((row) => Number(row.dataset['index']));
            expect(indexes).toContain(5000);
            expect(Math.min(...indexes)).toBeGreaterThan(4900);
            expect(names()).toContain('Item 5001');
        });

        it('scales the scroll range of a list taller than a browser allows', async () => {
            host.rows.set(makeRows(1_000_000));
            await settle();
            const spacer = root.querySelector('[data-part="spacer"]') as HTMLElement;
            expect(parseFloat(spacer.style.height)).toBe(8_900_000);
            expect(bodyRows().length).toBeLessThan(30);
        });
    });

    describe('sort', () => {
        it('toggles the sort with a click on the sort button, writes aria-sort and the model', async () => {
            // A header writes aria-sort once it holds a sort part, as the original does: a column with no sort part has none.
            expect(root.querySelector('[data-part="thead-cell"][data-field="name"]')?.getAttribute('aria-sort')).toBe('none');
            const idButton = root.querySelector('[data-part="thead-cell"][data-field="name"] [data-part="sort-button"]') as HTMLElement;
            idButton.click();
            await settle();
            expect(host.sort()).toEqual([{ field: 'name', order: 1 }]);
            expect(root.querySelector('[data-part="thead-cell"][data-field="name"]')?.getAttribute('aria-sort')).toBe('ascending');
            expect(root.querySelector('[data-part="thead-cell"][data-field="name"] [data-part="sort"]')?.getAttribute('data-sort-order')).toBe('asc');
            idButton.click();
            await settle();
            expect(names()[0]).toBe('Item 0050');
            expect(root.querySelector('[data-part="thead-cell"][data-field="name"] [data-part="sort"]')?.getAttribute('data-sort-order')).toBe('desc');
        });

        it('takes the sort from the model', async () => {
            host.sort.set([{ field: 'id', order: -1 }]);
            await settle();
            expect(names()[0]).toBe('Item 0050');
            expect(root.querySelector('[data-part="thead-cell"][data-field="id"]')?.getAttribute('aria-sort')).toBe('descending');
        });

        it('shows the priority of a multi sort', async () => {
            host.sort.set([
                { field: 'name', order: 1 },
                { field: 'id', order: -1 }
            ]);
            await settle();
            const priority = root.querySelector('[data-part="sort-priority"]') as HTMLElement;
            expect(priority.hasAttribute('hidden')).toBe(false);
            expect(priority.textContent?.trim()).toBe('2');
        });
    });

    describe('filter', () => {
        it('narrows the rows with the global filter', async () => {
            host.search.set('Item 0007');
            await settle();
            expect(names()).toEqual(['Item 0007']);
            expect((root.querySelector('[data-part="table"]') as HTMLElement).getAttribute('aria-rowcount')).toBe('2');
        });

        it('narrows the rows with the filters model and writes the value back', async () => {
            host.filters.set({ group: { matchMode: 'equals', value: 'even' } });
            await settle();
            expect(host.grid().engine.getRowCount()).toBe(25);
            host.grid().clearFilters();
            await settle();
            expect(host.grid().engine.getRowCount()).toBe(50);
            expect(Object.keys(host.filters()).length).toBe(0);
        });
    });

    describe('selection', () => {
        it('selects a row by click, marks it with data-selected and aria-selected, and writes the model', async () => {
            host.mode.set('multiple');
            await settle();
            const cell = bodyRows()[1]?.querySelector('[data-field="name"]') as HTMLElement;
            cell.click();
            await settle();
            expect(bodyRows()[1]?.hasAttribute('data-selected')).toBe(true);
            expect(bodyRows()[1]?.getAttribute('aria-selected')).toBe('true');
            expect([...host.selection().keys]).toEqual([2]);
            expect(host.clicks()).toBe(1);
        });

        it('keeps one row in single mode and clears with the model', async () => {
            host.mode.set('single');
            await settle();
            (bodyRows()[0]?.querySelector('[data-field="name"]') as HTMLElement).click();
            (bodyRows()[1]?.querySelector('[data-field="name"]') as HTMLElement).click();
            await settle();
            expect([...host.selection().keys]).toEqual([2]);
            host.selection.set(EMPTY_SELECTION);
            await settle();
            expect(root.querySelectorAll('[data-part="row"][data-selected]').length).toBe(0);
        });

        it('selects every row with Ctrl+A', async () => {
            host.mode.set('multiple');
            await settle();
            const header = root.querySelector('[data-part="thead-cell"][tabindex="0"]') as HTMLElement;
            header.focus();
            header.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowDown' }));
            await settle();
            (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ctrlKey: true, key: 'a' }));
            await settle();
            expect(host.selection().all).toBe(true);
        });
    });

    describe('pagination', () => {
        it('shows one page and follows the page model', async () => {
            host.paginator.set(true);
            await settle();
            expect(bodyRows().length).toBe(10);
            host.page.set(2);
            await settle();
            expect(names()[0]).toBe('Item 0021');
            expect(bodyRows()[0]?.getAttribute('aria-rowindex')).toBe('22');
        });

        it('goes back to page 0 with a new sort and writes the page model', async () => {
            host.paginator.set(true);
            await settle();
            host.grid().setPage(3);
            await settle();
            expect(host.page()).toBe(3);
            host.grid().sortColumn('name', -1);
            await settle();
            expect(host.page()).toBe(0);
        });

        it('changes the rows per page', async () => {
            host.paginator.set(true);
            await settle();
            host.size.set(20);
            await settle();
            expect(host.grid().engine.getRowCount()).toBe(20);
            // aria-rowcount counts the rows of every page, like the aria-rowindex of the rows: 50 rows and the header.
            expect((root.querySelector('[data-part="table"]') as HTMLElement).getAttribute('aria-rowcount')).toBe('51');
        });
    });

    describe('keyboard', () => {
        it('keeps one tab stop and moves it with the arrow keys', async () => {
            const stops = () => all('[tabindex="0"]').map((e) => `${e.dataset['part']}:${e.dataset['field']}`);
            expect(stops()).toEqual(['thead-cell:id']);
            const header = root.querySelector('[data-part="thead-cell"][tabindex="0"]') as HTMLElement;
            header.focus();
            const press = async (key: string, init: KeyboardEventInit = {}) => {
                (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init }));
                await settle();
            };
            await press('ArrowDown');
            expect(stops()).toEqual(['cell:id']);
            await press('ArrowRight');
            expect(stops()).toEqual(['cell:name']);
            await press('End');
            expect(stops()).toEqual(['cell:price']);
            await press('ArrowDown');
            expect(document.activeElement?.getAttribute('data-field')).toBe('price');
            expect(document.activeElement?.closest('[data-part="row"]')?.getAttribute('data-index')).toBe('1');
            await press('End', { ctrlKey: true });
            expect(document.activeElement?.closest('[data-part="row"]')?.getAttribute('data-index')).toBe('49');
            await press('Home', { ctrlKey: true });
            expect(document.activeElement?.getAttribute('data-part')).toBe('thead-cell');
            expect(document.activeElement?.getAttribute('data-field')).toBe('id');
        });

        it('sorts with Enter on a header cell', async () => {
            const header = root.querySelector('[data-part="thead-cell"][data-field="name"]') as HTMLElement;
            header.focus();
            header.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }));
            await settle();
            expect(host.sort()).toEqual([{ field: 'name', order: 1 }]);
        });

        it('announces through the live region', async () => {
            host.grid().announce('Hello grid');
            await settle();
            await new Promise((resolve) => setTimeout(resolve, 60));
            expect(root.querySelector('[data-part="live-region"]')?.textContent).toBe('Hello grid');
        });
    });

    describe('missing plugins', () => {
        it('logs one console.error naming the plugin and returns the empty result without throwing', async () => {
            const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
            const grid = host.grid();
            expect(await grid.exportCSV()).toBeNull();
            expect(await grid.exportCSV()).toBeNull();
            expect(grid.undo()).toBe(false);
            expect(grid.expandAllRows()).toBeUndefined();
            expect(grid.applyTransaction({})).toEqual({ skipped: true });
            const messages = error.mock.calls.map((call) => String(call[0]));
            expect(messages.filter((m) => m.includes('exportPlugin')).length).toBe(1);
            expect(messages.some((m) => m.includes('historyPlugin'))).toBe(true);
        });

        it('reports an input that needs a plugin the grid lacks', async () => {
            const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
            @Component({ standalone: true, imports: [DataGridParts], template: `<p-data-grid-root [data]="rows" dataKey="id" [paginator]="true" [reorderableColumns]="true"></p-data-grid-root>` })
            class Lacking {
                readonly rows = makeRows(3);
            }
            const lacking = TestBed.createComponent(Lacking);
            await lacking.whenStable();
            const messages = error.mock.calls.map((call) => String(call[0]));
            expect(messages.some((m) => m.includes('paginationPlugin'))).toBe(true);
            expect(messages.some((m) => m.includes('columnReorderPlugin'))).toBe(true);
            lacking.destroy();
        });

        it('logs error 129 when the plugins change after the grid was made', async () => {
            const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
            @Component({ standalone: true, imports: [DataGridParts], template: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins()"></p-data-grid-root>` })
            class Changing {
                readonly rows = makeRows(3);
                readonly plugins = signal<DataGridPluginEntry[]>([paginationPlugin()]);
            }
            const changing = TestBed.createComponent(Changing);
            await changing.whenStable();
            changing.componentInstance.plugins.set([frozenPlugin()]);
            await changing.whenStable();
            expect(error.mock.calls.some((call) => String(call[0]).includes('129'))).toBe(true);
            changing.destroy();
        });
    });

    describe('providers', () => {
        it('gives the plugins of provideDataGridPlugins and the defaults of provideDataGridDefaults to every grid below', async () => {
            @Component({
                standalone: true,
                imports: [DataGridParts],
                providers: [provideDataGridPlugins(() => [paginationPlugin()]), provideDataGridDefaults({ classes: { row: 'my-row' }, localeText: { empty: 'Nothing' } })],
                template: `<p-data-grid-root [data]="rows" dataKey="id" [paginator]="true" [rows]="2"
                    ><p-data-grid-table-container [style.height.px]="200"
                        ><p-data-grid-table
                            ><p-data-grid-thead
                                ><p-data-grid-thead-row><p-data-grid-thead-cell field="name" /></p-data-grid-thead-row></p-data-grid-thead
                            ><p-data-grid-tbody /></p-data-grid-table></p-data-grid-table-container
                ></p-data-grid-root>`
            })
            class Provided {
                readonly rows = makeRows(5);
                readonly grid = viewChild.required(DataGridRoot);
            }
            const provided = TestBed.createComponent(Provided);
            await provided.whenStable();
            await new Promise((resolve) => setTimeout(resolve, 30));
            await provided.whenStable();
            const element = provided.nativeElement as HTMLElement;
            expect(provided.componentInstance.grid().engine.hasPlugin('pagination')).toBe(true);
            expect(element.querySelectorAll('[data-part="row"]').length).toBe(2);
            expect(element.querySelector('[data-part="row"]')?.className).toContain('my-row');
            expect(provided.componentInstance.grid().engine.localeText().empty).toBe('Nothing');
            provided.destroy();
        });

        it('leaves the class names off with unstyled', async () => {
            @Component({
                standalone: true,
                imports: [DataGridParts],
                template: `<p-data-grid-root [data]="rows" dataKey="id" [unstyled]="true"
                    ><p-data-grid-table-container><p-data-grid-table /></p-data-grid-table-container
                ></p-data-grid-root>`
            })
            class Unstyled {
                readonly rows = makeRows(1);
            }
            const unstyled = TestBed.createComponent(Unstyled);
            await unstyled.whenStable();
            expect((unstyled.nativeElement as HTMLElement).querySelector('[data-part="table"]')?.className).not.toContain('p-data-grid-table');
            expect((unstyled.nativeElement as HTMLElement).querySelector('[data-part="table"]')?.getAttribute('data-part')).toBe('table');
            unstyled.destroy();
        });

        it('exports DATA_GRID_DEFAULTS as a token', () => {
            expect(DATA_GRID_DEFAULTS).toBeDefined();
        });
    });
});
