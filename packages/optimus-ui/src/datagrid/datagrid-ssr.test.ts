import { PLATFORM_ID, ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { columnReorderPlugin, columnResizePlugin, dataGridWorker, detailPlugin, editingPlugin, fillHandlePlugin, flashPlugin, groupPlugin, historyPlugin, paginationPlugin, pivotPlugin, treePlugin } from './core';
import { DataGridModule } from './datagrid.module';

// What this protects: a grid rendered by Angular on the server. The server has no layout and no animation frames: no `requestAnimationFrame`,
// `cancelAnimationFrame`, `ResizeObserver`, `matchMedia`, `Worker`, and an element without `getBoundingClientRect`. The grid must render its frame
// (header, aria) and the rows of `initialRows`, start no worker, throw nothing while it renders and when it is destroyed, and not touch the layout.

interface Item {
    id: number;
    kind: string;
    name: string;
    parent: number | null;
    price: number;
}

const ITEMS: Item[] = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, kind: i % 3 === 0 ? 'a' : 'b', name: `Name ${i + 1}`, parent: i > 0 && i % 4 === 0 ? i : null, price: (i + 1) * 10 }));

const TABLE = `
    <p-data-grid-table-container [style.height.px]="420" [style.width.px]="500">
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    <p-data-grid-thead-cell field="kind" [width]="100"><p-data-grid-thead-title>Kind</p-data-grid-thead-title></p-data-grid-thead-cell>
                    <p-data-grid-thead-cell field="name" [width]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                    <p-data-grid-thead-cell field="price" dataType="number" [width]="100"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef="let item of rows">
                    <p-data-grid-cell field="kind" />
                    <p-data-grid-cell field="name" />
                    <p-data-grid-cell field="price" />
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>`;

const TEMPLATE_1 = `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Items" locale="en-US" [initialRows]="10" [rowHeight]="40">${TABLE}</p-data-grid-root>`;

const TEMPLATE_2 = `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Items" locale="en-US" [rowHeight]="40">${TABLE}</p-data-grid-root>`;

const TEMPLATE_3 = `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Items" locale="en-US" [initialRows]="10" [plugins]="plugins" [sort]="[{ field: 'price', order: -1 }]" [paginator]="true" [rows]="20" selectionMode="multiple"
        >${TABLE}</p-data-grid-root
    >`;

const TEMPLATE_4 = `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Items" locale="en-US" [initialRows]="10" [plugins]="plugins" [groupRowsBy]="['kind']">${TABLE}</p-data-grid-root>`;

const TEMPLATE_5 = `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Items" locale="en-US" [plugins]="plugins" [treeMode]="true" parentField="parent">${TABLE}</p-data-grid-root>`;

const TEMPLATE_6 = `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Items" locale="en-US" [plugins]="plugins" [pivotMode]="true" [pivotRows]="['kind']" [pivotColumns]="['name']" [pivotValues]="[{ field: 'price', aggregation: 'sum' }]"
        >${TABLE}</p-data-grid-root
    >`;

@Component({
    standalone: true,
    imports: [DataGridModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: TEMPLATE_1
})
class PlainHost {
    readonly rows = ITEMS;
}

@Component({
    standalone: true,
    imports: [DataGridModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: TEMPLATE_2
})
class NoInitialRowsHost {
    readonly rows = ITEMS;
}

@Component({
    standalone: true,
    imports: [DataGridModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: TEMPLATE_3
})
class RichHost {
    readonly rows = ITEMS;
    readonly plugins = [columnResizePlugin(), columnReorderPlugin(), paginationPlugin({ paginator: true, rows: 20 }), editingPlugin(), flashPlugin(), historyPlugin(), fillHandlePlugin(), dataGridWorker({ workerThreshold: 5, worker: true })];
}

@Component({
    standalone: true,
    imports: [DataGridModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: TEMPLATE_4
})
class GroupHost {
    readonly rows = ITEMS;
    readonly plugins = [groupPlugin(), detailPlugin()];
}

@Component({
    standalone: true,
    imports: [DataGridModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: TEMPLATE_5
})
class TreeHost {
    readonly rows = ITEMS;
    readonly plugins = [treePlugin()];
}

@Component({
    standalone: true,
    imports: [DataGridModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: TEMPLATE_6
})
class PivotHost {
    readonly rows = ITEMS;
    readonly plugins = [pivotPlugin()];
}

const BROWSER_ONLY = ['requestAnimationFrame', 'cancelAnimationFrame', 'ResizeObserver', 'IntersectionObserver', 'matchMedia', 'Worker', 'requestIdleCallback'];

describe('DataGrid on the server', () => {
    let layoutReads: string[];

    beforeEach(() => {
        layoutReads = [];
        for (const name of BROWSER_ONLY) vi.stubGlobal(name, undefined);
        // What the Angular server build defines: `afterNextRender` and `afterEveryRender` do not run where it is true.
        vi.stubGlobal('ngServerMode', true);
        vi.stubGlobal('getComputedStyle', () => {
            layoutReads.push('getComputedStyle');
            throw new Error('getComputedStyle is not available on the server');
        });
        // The server DOM has no layout: the method is not there at all.
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => {
            layoutReads.push('getBoundingClientRect');
            throw new TypeError('e.getBoundingClientRect is not a function');
        });
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), { provide: PLATFORM_ID, useValue: 'server' }] });
    });

    afterEach(() => {
        TestBed.resetTestingModule();
        vi.unstubAllGlobals();
    });

    const render = async (type: new () => unknown) => {
        const errors: unknown[] = [];
        const onError = (event: ErrorEvent) => errors.push(event.error);
        window.addEventListener('error', onError);
        const fixture = TestBed.createComponent(type as never) as { nativeElement: HTMLElement; whenStable(): Promise<void>; destroy(): void; detectChanges(): void };
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 30));
        await fixture.whenStable();
        const root = fixture.nativeElement.querySelector('p-data-grid-root') as HTMLElement;
        const html = root.outerHTML;
        const rows = root.querySelectorAll('[data-part="row"]').length;
        const destroy = () => {
            fixture.destroy();
            window.removeEventListener('error', onError);
        };
        return { destroy, errors, html, root, rows };
    };

    it('renders the frame with the rows of initialRows and destroys without a browser global', async () => {
        const out = await render(PlainHost);
        expect(out.root.getAttribute('role') ?? out.root.querySelector('[role="grid"]')?.getAttribute('role')).toBeTruthy();
        expect(out.root.querySelector('[data-part="thead"]')).not.toBeNull();
        expect(out.root.querySelectorAll('[data-part="thead-cell"]').length).toBe(3);
        expect(out.rows).toBe(10);
        expect(() => out.destroy()).not.toThrow();
        expect(out.errors).toEqual([]);
        expect(layoutReads).toEqual([]);
    });

    it('draws no body rows without initialRows, since the server cannot tell how many fit', async () => {
        const out = await render(NoInitialRowsHost);
        expect(out.root.querySelectorAll('[data-part="thead-cell"]').length).toBe(3);
        expect(out.rows).toBe(0);
        expect(() => out.destroy()).not.toThrow();
        expect(layoutReads).toEqual([]);
    });

    it('renders a grid with the gesture, editing, flash, history, fill, pagination and worker plugins', async () => {
        const out = await render(RichHost);
        expect(out.root.querySelectorAll('[data-part="thead-cell"]').length).toBe(3);
        expect(out.rows).toBeGreaterThan(0);
        expect(() => out.destroy()).not.toThrow();
        expect(out.errors).toEqual([]);
        expect(layoutReads).toEqual([]);
    });

    it('starts no worker and no message channel for a sort over the worker threshold', async () => {
        const channel = vi.fn();
        vi.stubGlobal('MessageChannel', channel);
        const out = await render(RichHost);
        expect(channel).not.toHaveBeenCalled();
        out.destroy();
    });

    it('renders grouped, tree and pivot grids', async () => {
        for (const type of [GroupHost, TreeHost, PivotHost]) {
            const out = await render(type);
            expect(out.root.querySelector('[data-part="thead"]')).not.toBeNull();
            expect(() => out.destroy()).not.toThrow();
            expect(out.errors).toEqual([]);
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), { provide: PLATFORM_ID, useValue: 'server' }] });
        }
        expect(layoutReads).toEqual([]);
    });
});
