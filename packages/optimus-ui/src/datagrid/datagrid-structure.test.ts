import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { detailPlugin, groupKey, groupPlugin, pivotPlugin, treePlugin } from './core';
import { DataGridRoot } from './datagrid-root';
import { DataGridModule } from './datagrid.module';
import { DataGridRowToggleIconsUI } from './datagrid-structure-ui';

// What this protects: the DOM contract of the group, tree and detail parts (data-part, roles, aria, data attributes, the toggle and its
// indent), the treegrid role, the keys of group rows, the label cell that covers the columns before the first aggregate, and the rows
// a toggle opens.

interface Item {
    id: number;
    kind: string;
    name: string;
    parent: number | null;
    price: number;
}

const ITEMS: Item[] = [
    { id: 1, kind: 'a', name: 'Alpha', parent: null, price: 10 },
    { id: 2, kind: 'a', name: 'Beta', parent: 1, price: 20 },
    { id: 3, kind: 'b', name: 'Gamma', parent: 1, price: 30 },
    { id: 4, kind: 'b', name: 'Delta', parent: null, price: 40 },
    { id: 5, kind: 'b', name: 'Epsilon', parent: 4, price: 50 }
];

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridModule, DataGridRowToggleIconsUI],
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Items" [plugins]="plugins()" [groupRowsBy]="by()" [treeMode]="false">
            <p-data-grid-table-container [style.height.px]="320" [style.width.px]="500">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="kind" [width]="100"><p-data-grid-thead-title>Kind</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100" aggregate="sum"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="kind">
                                <p-data-grid-row-toggle [target]="detail() ? 'detail' : undefined"><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef let-group="group" let-count="count">
                            <p-data-grid-group-row>
                                <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                <span class="value">{{ group.value }}</span>
                                <span class="count">{{ count }}</span>
                            </p-data-grid-group-row>
                        </ng-template>
                        <ng-template pDataGridDetailRowDef let-item
                            ><span class="detail">Detail of {{ item.name }}</span></ng-template
                        >
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = ITEMS;
    readonly by = signal<readonly string[] | undefined>(['kind']);
    readonly detail = signal(false);
    readonly plugins = signal([groupPlugin()]);
}

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridModule],
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Items" [plugins]="[plugin]" [pivotMode]="true" [pivotRows]="['kind']" [pivotColumns]="['name']" [pivotValues]="[{ field: 'price', aggregation: 'sum' }]">
            <p-data-grid-table-container [style.height.px]="320" [style.width.px]="500">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="kind" [width]="100"><p-data-grid-thead-title>Kind</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header />
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class PivotHost {
    readonly rows = ITEMS;
    readonly plugin = pivotPlugin();
}

describe('DataGrid structure parts', () => {
    let fixture: ComponentFixture<Host>;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 30));
        await fixture.whenStable();
    };
    const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
    const one = (selector: string) => root.querySelector<HTMLElement>(selector) as HTMLElement;

    const mount = async (plugins: unknown[], setup?: (host: Host) => void) => {
        if (!document.getElementById('dg-test-structure')) {
            const sheet = document.createElement('style');
            sheet.id = 'dg-test-structure';
            sheet.textContent =
                '[data-scope="datagrid"][data-part="thead-row"],[data-scope="datagrid"][data-part="row"],[data-scope="datagrid"][data-part="group-row"]{display:grid;height:var(--px-data-grid-row-height,40px)}[data-scope="datagrid"][data-part="table-container"]{display:block;overflow:auto;position:relative}[data-scope="datagrid"][data-part="table"],[data-scope="datagrid"][data-part="tbody"],[data-scope="datagrid"][data-part="thead"]{display:block;position:relative}[data-scope="datagrid"][data-part="render-zone"]{position:absolute;top:0;left:0;right:0}';
            document.head.appendChild(sheet);
        }
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        const host = fixture.componentInstance;
        host.plugins.set(plugins as never);
        setup?.(host);
        root = fixture.nativeElement.querySelector('p-data-grid-root') ?? fixture.nativeElement;
        await settle();
    };

    afterEach(() => TestBed.resetTestingModule());
    beforeEach(() => undefined);

    it('draws a group row with its aria, its label cell over the columns before the first aggregate and one cell for each column', async () => {
        await mount([groupPlugin()]);
        expect(one('[data-part="table"]').getAttribute('role')).toBe('treegrid');
        const groups = all('[data-part="group-row"]');
        expect(groups.length).toBe(2);
        const first = groups[0] as HTMLElement;
        expect(first.getAttribute('aria-level')).toBe('1');
        expect(first.getAttribute('aria-setsize')).toBe('2');
        expect(first.getAttribute('aria-posinset')).toBe('1');
        expect(first.getAttribute('aria-expanded')).toBe('false');
        expect(first.getAttribute('aria-label')).toBe('a, 2 rows');
        expect(first.getAttribute('data-key')).toBe(groupKey(['a']));
        expect(first.getAttribute('data-key')?.startsWith('\u0001group:')).toBe(true);
        const cell = first.querySelector<HTMLElement>('[data-part="group-cell"]') as HTMLElement;
        expect(cell.getAttribute('role')).toBe('gridcell');
        expect(cell.getAttribute('aria-colspan')).toBe('2');
        expect(cell.getAttribute('data-field')).toBe('kind');
        expect(cell.style.width).toContain('--px-data-grid-group-label-width');
        expect(cell.querySelector('[data-part="group-label"] .value')?.textContent).toBe('a');
        const cells = Array.from(first.querySelectorAll<HTMLElement>(':scope > [data-part="cell"]'));
        expect(cells.map((c) => c.getAttribute('data-field'))).toEqual(['kind', 'name', 'price']);
        expect(cells.map((c) => c.hasAttribute('data-skip'))).toEqual([true, true, false]);
        expect(cells[2]?.textContent?.trim()).toBe('30');
    });

    it('makes the cell of a pressed toggle the tab stop of the grid and leaves the focus on the button (as the original)', async () => {
        await mount([groupPlugin()]);
        const toggle = one('[data-part="group-row"] [data-part="row-toggle-button"]');
        toggle.focus();
        toggle.click();
        await settle();
        const stops = all('[tabindex="0"]').map((e) => e.getAttribute('data-part'));
        expect(stops).toEqual(['group-cell']);
        expect(document.activeElement).toBe(toggle);
    });

    it('opens a group with the toggle, adds aria to the rows below and closes it again', async () => {
        await mount([groupPlugin()]);
        const toggle = one('[data-part="group-row"] [data-part="row-toggle-button"]');
        expect(toggle.getAttribute('aria-label')).toBe('Expand a');
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        toggle.click();
        await settle();
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(toggle.getAttribute('aria-label')).toBe('Collapse a');
        expect(one('[data-part="group-row"]').getAttribute('aria-expanded')).toBe('true');
        const rows = all('[data-part="row"]');
        expect(rows.length).toBe(2);
        expect(rows[0]?.getAttribute('aria-level')).toBe('2');
        expect(rows[0]?.getAttribute('aria-setsize')).toBe('2');
        expect(rows[1]?.getAttribute('aria-posinset')).toBe('2');
        expect(one('[data-part="group-row"] [data-part="row-toggle"]').hasAttribute('data-expanded')).toBe(true);
        toggle.click();
        await settle();
        expect(all('[data-part="row"]').length).toBe(0);
    });

    it('opens and closes a group with a double click on the label cell', async () => {
        await mount([groupPlugin()]);
        one('[data-part="group-cell"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        await settle();
        expect(all('[data-part="row"]').length).toBe(2);
    });

    it('marks the group row under the pointer with data-hover although rowHover is off, as the original does', async () => {
        await mount([groupPlugin()]);
        const group = one('[data-part="group-row"]');
        expect(group.hasAttribute('data-hover')).toBe(false);
        one('[data-part="group-cell"]').dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
        await settle();
        expect(group.hasAttribute('data-hover')).toBe(true);
    });

    it('indents a tree toggle by its level and leaves the leaf toggle without data-expandable', async () => {
        await mount([treePlugin({ parentKey: 'parent', defaultExpandedDepth: -1 })], (host) => host.by.set(undefined));
        expect(one('[data-part="table"]').getAttribute('role')).toBe('treegrid');
        const rows = all('[data-part="row"]');
        expect(rows.map((r) => r.getAttribute('aria-level'))).toEqual(['1', '2', '2', '1', '2']);
        const first = rows[0]?.querySelector<HTMLElement>('[data-part="row-toggle"]') as HTMLElement;
        expect(first.hasAttribute('data-expandable')).toBe(true);
        expect(first.hasAttribute('data-expanded')).toBe(true);
        expect(first.style.marginInlineStart).toBe('');
        expect(rows[0]?.getAttribute('aria-expanded')).toBe('true');
        const leaf = rows[1]?.querySelector<HTMLElement>('[data-part="row-toggle"]') as HTMLElement;
        expect(leaf.hasAttribute('data-expandable')).toBe(false);
        expect(leaf.getAttribute('style')).toContain('--p-data-grid-tree-indent');
        expect(leaf.querySelector('[data-part="row-toggle-button"]')?.hasAttribute('aria-expanded')).toBe(false);
        expect(rows[1]?.hasAttribute('aria-expanded')).toBe(false);
        expect(rows[1]?.getAttribute('aria-setsize')).toBe('2');
        for (const indicator of Array.from(leaf.querySelectorAll('[data-part="row-toggle-indicator"]'))) expect(indicator.hasAttribute('hidden')).toBe(true);
    });

    it('draws a detail row under an open row that covers every column', async () => {
        await mount([detailPlugin()], (host) => {
            host.by.set(undefined);
            host.detail.set(true);
        });
        expect(one('[data-part="table"]').getAttribute('role')).toBe('treegrid');
        const first = all('[data-part="row"]')[0] as HTMLElement;
        expect(first.getAttribute('aria-level')).toBe('1');
        expect(first.getAttribute('aria-expanded')).toBe('false');
        expect(first.hasAttribute('aria-posinset')).toBe(false);
        one('[data-part="row-toggle-button"]').click();
        await settle();
        const detail = one('[data-part="detail-row"]');
        expect(detail.getAttribute('aria-level')).toBe('2');
        expect(detail.getAttribute('data-key')).toBe('\u0001detail:1');
        const cell = detail.querySelector<HTMLElement>('[data-part="detail-cell"]') as HTMLElement;
        expect(cell.getAttribute('aria-colspan')).toBe('3');
        expect(cell.getAttribute('data-field')).toBe('kind');
        expect(cell.querySelector('.detail')?.textContent).toBe('Detail of Alpha');
        expect(all('[data-part="row"]')[0]?.getAttribute('aria-expanded')).toBe('true');
    });

    it('answers the structure methods of the root through the plugins', async () => {
        await mount([groupPlugin()]);
        const grid = fixture.componentInstance.grid();
        expect(grid.groupInfo(0)).toMatchObject({ count: 2, expanded: false, field: 'kind', value: 'a' });
        grid.expandAllRows();
        await settle();
        expect(all('[data-part="row"]').length).toBe(5);
        grid.collapseAllRows();
        await settle();
        expect(all('[data-part="row"]').length).toBe(0);
    });

    it('draws the default group rows of a pivot grid that has no group row template', async () => {
        await TestBed.configureTestingModule({ imports: [PivotHost], providers: [provideZonelessChangeDetection()] }).compileComponents();
        const pivot = TestBed.createComponent(PivotHost);
        await pivot.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 60));
        await pivot.whenStable();
        const groups = Array.from((pivot.nativeElement as HTMLElement).querySelectorAll('[data-part="group-row"]'));
        expect(groups.length).toBe(2);
    });
});
