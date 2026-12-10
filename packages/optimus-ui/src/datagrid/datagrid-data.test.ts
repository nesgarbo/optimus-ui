import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataGridBlockRequest, DataGridBlockResponse } from '@openng/optimus-ui/types/datagrid';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flashPlugin, liveDataPlugin, serverPlugin } from './core';
import { DataGridRoot } from './datagrid-root';
import { DataGridUI } from './datagrid-ui';
import { DataGridModule, DataGridParts } from './datagrid.module';

// What this protects: the Angular side of server and live data: loading rows (data-loading, aria-busy, row.loading), the loading attributes of
// the root, the error part with its retry button and its template, the new rows button, the flash attributes of the cells, and the methods
// that name the plugin they need.

interface Item {
    id: number;
    name: string;
    price: number;
}

const ITEMS: Item[] = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}`, price: 10 + i }));

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts],
    template: `
        <p-data-grid-root
            dataMode="server"
            dataKey="id"
            ariaLabel="Server rows"
            [dataSource]="source"
            [plugins]="plugins"
            [blockSize]="10"
            [requestDelay]="0"
            (loadStart)="starts.set(starts() + 1)"
            (loadEnd)="ends.set(ends() + 1)"
            (requestError)="errors.set(errors() + 1)"
        >
            <p-data-grid-table-container [style.height.px]="240" [style.width.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="80"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="160"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of []; let row = row">
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="name">
                                @if (!row.loading) {
                                    {{ $any(item).name }}
                                }
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
                <p-data-grid-error>
                    @if (custom()) {
                        <ng-template pDataGridErrorDef let-error="error" let-retry="retry">
                            <strong data-test="message">{{ $any(error).message }}</strong>
                            <button type="button" data-test="again" (click)="retry()">Again</button>
                        </ng-template>
                    }
                </p-data-grid-error>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class ServerHost {
    readonly grid = viewChild.required(DataGridRoot);
    readonly plugins = [serverPlugin()];
    readonly requests: DataGridBlockRequest[] = [];
    readonly failing = signal(false);
    readonly custom = signal(false);
    readonly starts = signal(0);
    readonly ends = signal(0);
    readonly errors = signal(0);
    readonly pending: Array<() => void> = [];
    readonly source = {
        getRows: (request: DataGridBlockRequest<AbortSignal>) => {
            this.requests.push(request);
            return new Promise<DataGridBlockResponse>((resolve, reject) => {
                this.pending.push(() => (this.failing() ? reject(new Error('The server could not be reached')) : resolve({ rowCount: ITEMS.length, rows: ITEMS.slice(request.start, request.end) })));
            });
        }
    };
}

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts],
    template: `
        <p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Live rows" [plugins]="plugins" [sort]="[{ field: 'id', order: -1 }]">
            <p-data-grid-table-container [style.height.px]="120" [style.width.px]="400">
                <p-data-grid-new-rows />
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="80"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class LiveHost {
    readonly grid = viewChild.required(DataGridRoot);
    readonly plugins = [liveDataPlugin(), flashPlugin()];
    readonly rows: Item[] = ITEMS.map((item) => ({ ...item }));
}

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridUI],
    template: `<p-data-grid-ui [dataSource]="source" dataKey="id" [columns]="['name', 'price']" ariaLabel="From a server" paginator [rows]="10" />`
})
class UiServerHost {
    readonly requests: DataGridBlockRequest[] = [];
    readonly source = {
        getRows: (request: DataGridBlockRequest<AbortSignal>) => {
            this.requests.push(request);
            return Promise.resolve<DataGridBlockResponse>({ rowCount: ITEMS.length, rows: ITEMS.slice(request.start, request.end) });
        }
    };
}

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridParts],
    template: `
        <p-data-grid-root dataMode="infinite" dataKey="id" ariaLabel="Endless" [dataSource]="source" [plugins]="plugins" [blockSize]="10" [requestDelay]="0">
            <p-data-grid-table-container [style.height.px]="240" [style.width.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="80"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class InfiniteHost {
    readonly plugins = [serverPlugin()];
    readonly source = {
        getRows: (request: DataGridBlockRequest<AbortSignal>) => Promise.resolve<DataGridBlockResponse>({ hasMore: request.end < 100, rows: ITEMS.slice(request.start, request.end) })
    };
}

describe('DataGrid server and live data', () => {
    const wait = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));

    beforeEach(() => {
        if (!document.getElementById('dg-test-structure')) {
            const sheet = document.createElement('style');
            sheet.id = 'dg-test-structure';
            sheet.textContent =
                '[data-scope="datagrid"][data-part="thead-row"],[data-scope="datagrid"][data-part="row"]{display:grid;height:var(--px-data-grid-row-height,40px)}[data-scope="datagrid"][data-part="table-container"]{display:block;overflow:auto;position:relative}[data-scope="datagrid"][data-part="table"],[data-scope="datagrid"][data-part="tbody"],[data-scope="datagrid"][data-part="thead"]{display:block;position:relative}[data-scope="datagrid"][data-part="render-zone"]{position:absolute;top:0;left:0;right:0}';
            document.head.appendChild(sheet);
        }
    });

    afterEach(() => vi.restoreAllMocks());

    describe('server rows', () => {
        let fixture: ComponentFixture<ServerHost>;
        let host: ServerHost;
        let root: HTMLElement;

        const settle = async () => {
            await fixture.whenStable();
            await wait();
            await fixture.whenStable();
        };
        const answer = async () => {
            host.pending.splice(0).forEach((run) => run());
            await settle();
        };

        beforeEach(async () => {
            await TestBed.configureTestingModule({ imports: [ServerHost, DataGridModule], providers: [provideZonelessChangeDetection()] }).compileComponents();
            fixture = TestBed.createComponent(ServerHost);
            host = fixture.componentInstance;
            await settle();
            root = fixture.nativeElement.querySelector('p-data-grid-root');
        });

        afterEach(() => fixture.destroy());

        it('draws loading rows with data-loading and aria-busy, and marks the root busy while the block is on its way', async () => {
            const row = root.querySelector('[data-part="row"]') as HTMLElement;
            expect(row.hasAttribute('data-loading')).toBe(true);
            expect(row.getAttribute('aria-busy')).toBe('true');
            expect(row.getAttribute('data-key')).toBe('\u0001pending:0');
            expect(row.querySelector('[data-field="name"]')?.textContent?.trim()).toBe('');
            expect(root.hasAttribute('data-loading')).toBe(true);
            // The original puts aria-busy on the table, not on the root (a demo may add its own to the root).
            expect(root.hasAttribute('aria-busy')).toBe(false);
            expect(root.querySelector('[data-part="table"]')?.getAttribute('aria-busy')).toBe('true');
            expect(host.starts()).toBe(1);
        });

        it('shows the rows when the block arrives and clears the loading attributes of the row and the root', async () => {
            // At rest the grid asks for the visible block only (the original reads "1 request" at load).
            await answer();
            const row = root.querySelector('[data-part="row"]') as HTMLElement;
            expect(row.hasAttribute('data-loading')).toBe(false);
            expect(row.getAttribute('aria-busy')).toBeNull();
            expect(row.querySelector('[data-field="name"]')?.textContent?.trim()).toBe('Item 1');
            expect(root.hasAttribute('data-loading')).toBe(false);
            expect(root.hasAttribute('data-computing')).toBe(false);
            expect(root.querySelector('[data-part="table"]')?.hasAttribute('aria-busy')).toBe(false);
            expect(host.ends()).toBeGreaterThan(0);
            expect(host.grid().rowWindow()).toMatchObject({ first: 0 });
        });

        it('keeps the error part hidden until a block failed, then shows the message and a retry button that asks again', async () => {
            const error = root.querySelector('[data-part="error"]') as HTMLElement;
            expect(error.hasAttribute('hidden')).toBe(true);
            host.failing.set(true);
            await answer();
            expect(error.hasAttribute('hidden')).toBe(false);
            expect(host.errors()).toBe(1);
            expect(error.textContent).toContain('The rows could not be loaded');
            const retry = error.querySelector('[data-part="error-retry"]') as HTMLButtonElement;
            expect(retry.textContent?.trim()).toBe('Try again');
            expect(retry.className).toContain('p-data-grid-error-retry');
            const asked = host.requests.length;
            expect(root.querySelector('[data-part="alert-region"]')?.textContent).toContain('could not be loaded');
            host.failing.set(false);
            retry.focus();
            retry.click();
            await answer();
            // The alert goes away with the retry, and the focus returns to the grid (the first header cell is its tab stop).
            expect(root.querySelector('[data-part="alert-region"]')?.textContent).toBe('');
            expect((document.activeElement as HTMLElement | null)?.getAttribute('data-part')).toBe('thead-cell');
            expect(host.requests.length).toBeGreaterThan(asked);
            expect(error.hasAttribute('hidden')).toBe(true);
            expect(root.querySelector('[data-part="row"] [data-field="name"]')?.textContent?.trim()).toBe('Item 1');
        });

        it('draws the content of a pDataGridErrorDef template with the error and retry', async () => {
            host.custom.set(true);
            host.failing.set(true);
            await settle();
            await answer();
            const message = root.querySelector('[data-test="message"]');
            expect(message?.textContent).toBe('The server could not be reached');
            host.failing.set(false);
            (root.querySelector('[data-test="again"]') as HTMLElement).click();
            await answer();
            expect(root.querySelector('[data-part="error"]')?.hasAttribute('hidden')).toBe(true);
        });

        it('sets the covered area of the overlays from the table container', async () => {
            const error = root.querySelector('[data-part="error"]') as HTMLElement;
            expect(error.style.getPropertyValue('--px-data-grid-overlay-width')).toBe('400px');
            expect(error.style.getPropertyValue('--px-data-grid-overlay-top')).toBe('40px');
        });

        it('asks a client grid method for the plugin it needs', () => {
            const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
            expect(host.grid().flushTransactions()).toBeNull();
            expect(spy.mock.calls.some((call) => String(call[0]).includes('liveDataPlugin'))).toBe(true);
        });
    });

    describe('live rows', () => {
        let fixture: ComponentFixture<LiveHost>;
        let host: LiveHost;
        let root: HTMLElement;

        const settle = async () => {
            await fixture.whenStable();
            await wait(60);
            await fixture.whenStable();
        };
        const priceCell = (id: number) => root.querySelector(`[data-part="row"][data-key="${id}"] [data-field="price"]`) as HTMLElement | null;

        beforeEach(async () => {
            await TestBed.configureTestingModule({ imports: [LiveHost, DataGridModule], providers: [provideZonelessChangeDetection()] }).compileComponents();
            fixture = TestBed.createComponent(LiveHost);
            host = fixture.componentInstance;
            await settle();
            root = fixture.nativeElement.querySelector('p-data-grid-root');
        });

        afterEach(() => fixture.destroy());

        it('applies a transaction and flashes the cell that changed in the direction it went', async () => {
            const result = host.grid().applyTransaction({ update: [{ id: 30, name: 'Item 30', price: 99 }] });
            expect('skipped' in result && result.skipped).toBeFalsy();
            await settle();
            expect(priceCell(30)?.textContent?.trim()).toBe('99');
            expect(priceCell(30)?.getAttribute('data-flash')).toBe('up');
            host.grid().applyTransaction({ update: [{ id: 30, name: 'Item 30', price: 5 }] });
            await settle();
            expect(priceCell(30)?.getAttribute('data-flash')).toBe('down');
            expect(priceCell(29)?.hasAttribute('data-flash')).toBe(false);
        });

        it('hides the new rows button until rows arrive above the view and shows their count after a scroll', async () => {
            const part = root.querySelector('[data-part="new-rows"]') as HTMLElement;
            expect(part.hasAttribute('hidden')).toBe(true);
            expect(part.querySelector('[data-part="new-rows-button"]')).not.toBeNull();
            const container = root.querySelector('[data-part="table-container"]') as HTMLElement;
            container.scrollTop = 200;
            container.dispatchEvent(new Event('scroll'));
            await settle();
            host.grid().applyTransaction({
                add: [
                    { id: 31, name: 'Item 31', price: 1 },
                    { id: 32, name: 'Item 32', price: 2 }
                ]
            });
            await settle();
            expect(part.hasAttribute('hidden')).toBe(false);
            expect(part.querySelector('[data-part="new-rows-button"]')?.textContent?.trim()).toBe('2 new rows');
            (part.querySelector('[data-part="new-rows-button"]') as HTMLElement).click();
            await settle();
            expect(container.scrollTop).toBe(0);
            expect(part.hasAttribute('hidden')).toBe(true);
        });
    });
    describe('the ready-made tag with a dataSource', () => {
        it('installs the server plugin, loads one page per request and draws the loading and error parts', async () => {
            await TestBed.configureTestingModule({ imports: [UiServerHost], providers: [provideZonelessChangeDetection()] }).compileComponents();
            const fixture = TestBed.createComponent(UiServerHost);
            await fixture.whenStable();
            await wait(60);
            await fixture.whenStable();
            const root = fixture.nativeElement.querySelector('[data-part="root"]') as HTMLElement;
            expect(fixture.componentInstance.requests).toHaveLength(1);
            expect(fixture.componentInstance.requests[0]).toMatchObject({ start: 0, end: 10 });
            expect(root.querySelectorAll('[data-part="row"]').length).toBeGreaterThan(0);
            expect(root.querySelector('[data-part="row"] [data-field="name"]')?.textContent?.trim()).toBe('Item 1');
            expect(root.querySelector('[data-part="table-container"] > [data-part="loading"]')).not.toBeNull();
            expect(root.querySelector('[data-part="table-container"] > [data-part="error"]')).not.toBeNull();
            // A paginator with no height takes the height of the page, not a fixed 24rem.
            expect((root.querySelector('[data-part="table-container"]') as HTMLElement).style.height).toBe('');
            fixture.destroy();
        });
    });
    describe('infinite scroll', () => {
        it('writes aria-rowcount -1 while more rows may come, as the original does', async () => {
            await TestBed.configureTestingModule({ imports: [InfiniteHost], providers: [provideZonelessChangeDetection()] }).compileComponents();
            const fixture = TestBed.createComponent(InfiniteHost);
            await fixture.whenStable();
            await wait(60);
            await fixture.whenStable();
            const grid = fixture.nativeElement.querySelector('[role="grid"]') as HTMLElement;
            expect(grid.getAttribute('aria-rowcount')).toBe('-1');
            fixture.destroy();
        });
    });
});
