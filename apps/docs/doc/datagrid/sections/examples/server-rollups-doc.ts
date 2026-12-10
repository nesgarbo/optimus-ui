import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesRetailServerRollupsDemo } from '../../demos/examples-retail-server-rollups-demo';

@Component({
    selector: 'dg-examples-server-rollups-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesRetailServerRollupsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-server-rollups-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="server-rollups-try-it">Try it</h3>
            <ol>
                <li>Look at the list under the grid; the first request asks for the regions.</li>
                <li>Open Asia, then India; each opens with one more request.</li>
                <li>Open a product to load its sales.</li>
                <li>Watch the counter above the grid for the requests and the cancellations.</li>
            </ol>
            <h3 id="server-rollups-how-it-is-built">How it is built</h3>
            <ul>
                <li>Server-side data for the requests.</li>
                <li>Server-side grouping for the levels.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a> for the sums.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesServerRollupsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridDataSource, DataGridGroupLabelUI, DataGridParts, type DataGridRowsRequest, groupPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createSales, type Sale } from '../data/sales';
import { createMockServer } from '../data/server';

interface Request {
    readonly id: number;
    readonly asked: string;
    readonly rows: number;
    readonly ms: number;
}

const ROWS = 500_000;
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

function describe(request: DataGridRowsRequest): string {
    const path = request.groupKeys ?? [];
    const level = request.groupBy?.[path.length];
    const where = path.length > 0 ? \` in \${path.join(' / ')}\` : '';

    return level ? \`groups by \${level}\${where}\` : \`sales \${request.start + 1} to \${request.end}\${where}\`;
}

@Component({
    selector: 'data-grid-server-rollups-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: \`
        <div class="server-rollups-demo">
            <div class="bar">
                <i class="pi pi-server" aria-hidden="true"></i>
                <p class="stats" role="status">{{ total }} sales stay on the server. {{ stats().received }} {{ stats().received === 1 ? 'request' : 'requests' }} so far, {{ stats().cancelled }} cancelled.</p>
            </div>
            <p-data-grid-root
                dataMode="server"
                [dataSource]="source"
                dataKey="id"
                [plugins]="plugins"
                ariaLabel="Sales grouped on a server by region, country and product"
                [groupRowsBy]="groupBy"
                groupCountField="items"
                [blockSize]="100"
                [rowHeight]="40"
            >
                <p-data-grid-table-container [style.height.px]="400">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="region" [width]="300"><p-data-grid-thead-title>Region / Country / Product</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="date" dataType="date" [width]="130" [valueFormatter]="dated"><p-data-grid-thead-title>Date</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="channel" [width]="110"><p-data-grid-thead-title>Channel</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="units" dataType="number" [width]="110" aggregate="sum" [valueFormatter]="whole"><p-data-grid-thead-title>Units</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="revenue" dataType="number" [width]="150" aggregate="sum" [valueFormatter]="money"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of source">
                                <p-data-grid-cell field="region" />
                                <p-data-grid-cell field="date" />
                                <p-data-grid-cell field="channel" />
                                <p-data-grid-cell field="units" />
                                <p-data-grid-cell field="revenue" />
                            </p-data-grid-row>
                            <ng-template pDataGridGroupRowDef>
                                <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                            </ng-template>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
            <ol class="log" aria-label="Requests the grid sent, newest first">
                @for (entry of log(); track entry.id) {
                    <li>
                        <span>#{{ entry.id }}</span>
                        <span class="what">{{ entry.asked }}</span>
                        <span>{{ entry.rows }} rows</span><span>{{ entry.ms }} ms</span>
                    </li>
                }
            </ol>
        </div>
    \`,
    styles: \`
        .server-rollups-demo {
            display: grid;
            gap: 0.75rem;
            font-variant-numeric: tabular-nums;
        }

        .bar {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            padding: 0.625rem 1rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: var(--p-content-border-radius);
            background: var(--p-content-background);
        }

        .bar svg {
            flex: none;
            color: var(--p-primary-color);
        }

        .stats {
            flex: 1;
            margin: 0;
            font-size: 0.875rem;
            color: var(--p-text-muted-color);
        }

        .log {
            display: grid;
            gap: 0.125rem;
            max-block-size: 9rem;
            margin: 0;
            padding: 0;
            overflow: auto;
            list-style: none;
            font-size: 0.8125rem;
            color: var(--p-text-muted-color);
        }

        .log li {
            display: flex;
            gap: 0.75rem;
        }

        .log .what {
            flex: 1;
            color: var(--p-text-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerRollupsDemo {
    readonly plugins = [serverPlugin(), groupPlugin()];
    readonly groupBy = ['region', 'country', 'product'];
    readonly total = ROWS.toLocaleString('en-US');
    readonly money = (value: unknown) => dollars.format(Number(value));
    readonly whole = (value: unknown) => Number(value).toLocaleString('en-US');
    readonly dated = (value: unknown) => (value instanceof Date ? day.format(value) : '');
    readonly log = signal<readonly Request[]>([]);
    private readonly server = createMockServer<Sale>(createSales(ROWS, 21), { sum: ['revenue', 'units'], latency: [120, 360] });
    readonly stats = this.server.stats;
    private next = 0;

    readonly source: DataGridDataSource<Sale> = {
        getRows: async (request) => {
            const id = ++this.next;
            const started = performance.now();
            const answer = await this.server.dataSource.getRows(request);
            const grouped = (request.groupBy?.length ?? 0) > (request.groupKeys?.length ?? 0);
            const rows = grouped
                ? answer.rows.map((row) => {
                      const { count, ...rest } = row as unknown as Record<string, unknown>;

                      return { ...rest, items: count } as unknown as Sale;
                  })
                : answer.rows;

            this.log.update((current) => [{ id, asked: describe(request), rows: rows.length, ms: Math.round(performance.now() - started) }, ...current].slice(0, 12));

            return { ...answer, rows };
        }
    };
}`
    };
}
