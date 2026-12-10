import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesLargeDataTenMillionRowsDemo } from '../../demos-live/features-large-data-ten-million-rows-demo';

@Component({
    selector: 'dg-data-binding-columnar-sources-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesLargeDataTenMillionRowsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Press Make 10,000,000 rows, then sort a column or search the names. The text under the grid shows the memory the arrays take.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-ten-million-rows-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="columnar-sources-making-a-source">Making a source</h3>
            <p><i>createColumnarSource(rowCount, columns)</i> takes the number of rows and one vector per field. <i>type</i> says what the column holds:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th><i>type</i></th>
                            <th>Arrays it takes</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>number</i></td>
                            <td><i>values</i>: a <i>Float64Array</i>, <i>Float32Array</i>, an <i>Int</i> or a <i>Uint</i> array</td>
                        </tr>
                        <tr>
                            <td><i>string</i></td>
                            <td><i>codes</i> (a <i>Uint8Array</i>, <i>Uint16Array</i> or <i>Uint32Array</i>) and <i>dictionary</i></td>
                        </tr>
                        <tr>
                            <td><i>date</i></td>
                            <td><i>values</i>: a <i>Float64Array</i> of milliseconds since the epoch</td>
                        </tr>
                        <tr>
                            <td><i>boolean</i></td>
                            <td><i>values</i>: a <i>Uint8Array</i> of 0 and 1</td>
                        </tr>
                        <tr>
                            <td><i>bigint</i></td>
                            <td><i>values</i>: a <i>BigInt64Array</i> or <i>BigUint64Array</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A text column stores each distinct text once in <i>dictionary</i>, and each row holds the position of its text in <i>codes</i>. A missing value is a set bit in the <i>nulls</i> array of the column.</p>
            <p>Bind it like an array:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Sorting, filtering, search, selection and scrolling work as they do for objects. From 200,000 rows add <i>dataGridWorker()</i> to <i>plugins</i>; see
                <a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">Sorting and filtering in a worker</a>.
            </p>
            <h3 id="columnar-sources-validation">Validation</h3>
            <p>
                <i>createColumnarSource</i> checks that every array has <i>rowCount</i> entries and that every code is inside its dictionary. For arrays from a trusted producer, such as a worker or an Arrow reader, pass
                <i>&#123; validateCodes: false &#125;</i> to skip the code check. The demo does this.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="columnar-sources-changing-a-column">Changing a column</h3>
            <p><i>source.update(field, vector)</i> replaces one column with a new vector and the grid follows.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="columnar-sources-details">Details</h3>
            <ul>
                <li><i>dataKey</i> must name a column.</li>
                <li>A columnar source takes no transactions; <i>applyColumnChanges</i> turns a list of changes into column updates.</li>
                <li>A <i>valueGetter</i> works, but sorting and filtering then build their columns row by row.</li>
                <li>Ten million rows of eight columns take about 320 MB; see <a [routerLink]="'/datagrid/large-data'" fragment="measurements" class="doc-link">Measurements</a>.</li>
                <li>Memory, null bits and change notices are under <a [routerLink]="'/datagrid/reference'" fragment="data" class="doc-link">Data details</a>.</li>
            </ul>
            <h3 id="columnar-sources-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="reading-rows" class="doc-link">Reading rows</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="arrow" class="doc-link">Apache Arrow</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="measurements" class="doc-link">Measurements</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgDataBindingColumnarSourcesDoc {
    readonly code1: Code = {
        typescript: `import { createColumnarSource } from '@primeui/angular-datagrid';

const source = createColumnarSource(ids.length, {
    id: { type: 'number', values: ids },
    name: { type: 'string', codes: nameCodes, dictionary: names },
    price: { type: 'number', values: prices, nulls: priceNulls },
    created: { type: 'date', values: createdMs }
});`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root [data]="source" dataKey="id" ariaLabel="Products">
    <p-data-grid-table-container [style.height.px]="420">
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    <p-data-grid-thead-cell field="id" dataType="number"
                        ><p-data-grid-sort><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-sort></p-data-grid-thead-cell
                    >
                    <p-data-grid-thead-cell field="name"
                        ><p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-sort></p-data-grid-thead-cell
                    >
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef="let row of source">
                    <p-data-grid-cell field="id" />
                    <p-data-grid-cell field="name" />
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code3: Code = { typescript: `const source = createColumnarSource(rowCount, columns, { validateCodes: false });` };
    readonly code4: Code = { typescript: `source.update('price', { type: 'number', values: nextPrices });` };
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type ColumnarSource, type ColumnVector, createColumnarSource, DataGridParts, DataGridRoot, DataGridSelectionCheckboxUI, DataGridSortIconsUI, dataGridWorker } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';

const ROWS = 10_000_000;

function generate() {
    const scope = self as unknown as { onmessage: ((event: { data: { rows: number } }) => void) | null; postMessage(message: unknown, transfer?: ArrayBuffer[]): void };

    scope.onmessage = ({ data: { rows } }) => {
        const hash = (i: number, salt: number) => {
            let h = Math.imul(i ^ salt, 0x2c1b3c6d);

            h ^= h >>> 12;
            h = Math.imul(h, 0x297a2d39);
            h ^= h >>> 15;

            return h >>> 0;
        };

        const kinds = ['Oak', 'Studio', 'Nomad', 'Atlas', 'Pixel', 'Summit', 'Harbor', 'Linen', 'Quartz', 'Field'];
        const words = ['Desk', 'Lamp', 'Chair', 'Shelf', 'Keyboard', 'Notebook', 'Cable', 'Dock', 'Headset', 'Webcam', 'Stand', 'Mat', 'Charger', 'Speaker', 'Hub'];
        const names = Array.from({ length: 5000 }, (_, i) => \`\${kinds[i % 10]} \${words[Math.floor(i / 10) % 15]} \${String(i).padStart(5, '0')}\`);
        const categories = ['Accessories', 'Clothing', 'Electronics', 'Fitness', 'Garden', 'Grocery', 'Home', 'Office', 'Outdoor', 'Pets', 'Toys', 'Travel'];
        const id = new Int32Array(rows);
        const name = new Uint16Array(rows);
        const category = new Uint8Array(rows);
        const price = new Float64Array(rows);
        const quantity = new Int32Array(rows);
        const rating = new Float32Array(rows);
        const ratingNulls = new Uint32Array(Math.ceil(rows / 32));
        const created = new Float64Array(rows);
        const active = new Uint8Array(rows);
        const epoch = Date.UTC(2024, 0, 1);

        for (let i = 0; i < rows; i++) {
            id[i] = i + 1;
            name[i] = hash(i, 1) % 5000;
            category[i] = hash(i, 2) % 12;
            price[i] = (hash(i, 3) % 100000) / 100;
            quantity[i] = (hash(i, 4) % 600) - 20;
            rating[i] = (hash(i, 5) % 50) / 10;
            created[i] = epoch + (hash(i, 6) % 365) * 86400000;
            active[i] = hash(i, 7) % 10 < 7 ? 1 : 0;

            if (hash(i, 8) % 20 === 0) ratingNulls[i >>> 5] |= 1 << (i & 31);

            if ((i & 0x3ffff) === 0) scope.postMessage({ progress: i / rows });
        }

        scope.postMessage({ names, categories, id, name, category, price, quantity, rating, ratingNulls, created, active }, [
            id.buffer,
            name.buffer,
            category.buffer,
            price.buffer,
            quantity.buffer,
            rating.buffer,
            ratingNulls.buffer,
            created.buffer,
            active.buffer
        ]);
    };
}

interface Generated {
    names: string[];
    categories: string[];
    id: Int32Array;
    name: Uint16Array;
    category: Uint8Array;
    price: Float64Array;
    quantity: Int32Array;
    rating: Float32Array;
    ratingNulls: Uint32Array;
    created: Float64Array;
    active: Uint8Array;
}

function toSource(g: Generated): ColumnarSource {
    const columns: Record<string, ColumnVector> = {
        id: { type: 'number', values: g.id },
        name: { type: 'string', codes: g.name, dictionary: g.names },
        category: { type: 'string', codes: g.category, dictionary: g.categories },
        price: { type: 'number', values: g.price },
        quantity: { type: 'number', values: g.quantity },
        rating: { type: 'number', values: g.rating, nulls: g.ratingNulls },
        created: { type: 'date', values: g.created },
        active: { type: 'boolean', values: g.active }
    };

    return createColumnarSource(ROWS, columns, { validateCodes: false });
}

function bytesOf(source: ColumnarSource): number {
    let bytes = 0;

    for (const field of ['id', 'name', 'category', 'price', 'quantity', 'rating', 'created', 'active']) {
        const vector = source.column(field)!;

        bytes += (vector.type === 'string' ? vector.codes.byteLength : vector.values.byteLength) + (vector.nulls?.byteLength ?? 0);
    }

    return bytes;
}

@Component({
    selector: 'data-grid-ten-million-rows-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts, DecimalPipe, FormsModule, ButtonDirective, InputText, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton severity="contrast" type="button" (click)="start()" [disabled]="phase() === 'generating' || phase() === 'ready'">Make {{ rows | number }} rows</button>
            <label class="flex items-center gap-2">
                Search names
                <input pInputText type="search" [ngModel]="query()" (ngModelChange)="query.set($event)" [disabled]="phase() !== 'ready'" />
            </label>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="last()" [disabled]="phase() !== 'ready'">Go to the last row</button>
        </div>
        <span class="status block mb-3" role="status">{{ status() }}</span>
        @if (source(); as data) {
            <p-data-grid-root #grid [data]="data" dataKey="id" [plugins]="plugins" ariaLabel="Ten million products" selectionMode="multiple" [globalFilter]="query()" [globalFilterFields]="['name']">
                <p-data-grid-table-container [style.height.px]="420">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="select" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                                @for (column of columns; track column.field) {
                                    <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                            <p-data-grid-sort-priority />
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                }
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of data">
                                <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                @for (column of columns; track column.field) {
                                    <p-data-grid-cell [field]="column.field" />
                                }
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                        <p-data-grid-empty-tbody />
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <p-data-grid-status-bar>
                    <ng-template pDataGridStatusBarDef let-rowCount="rowCount" let-totalRecords="totalRecords" let-filtered="filtered">
                        <span>{{ rowCount | number }} {{ filtered ? 'of ' + (totalRecords | number) + ' ' : '' }}rows</span>
                    </ng-template>
                </p-data-grid-status-bar>
            </p-data-grid-root>
        }
        @if (memory(); as note) {
            <p class="m-0 mt-3">{{ note }}</p>
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TenMillionRowsDemo {
    readonly plugins = [dataGridWorker()];
    readonly rows = ROWS;
    readonly phase = signal<'idle' | 'generating' | 'ready'>('idle');
    readonly progress = signal(0);
    readonly source = signal<ColumnarSource | null>(null);
    readonly query = signal('');
    readonly grid = viewChild(DataGridRoot);
    readonly columns = [
        { field: 'id', title: 'Id', width: 110, dataType: 'number' as const },
        { field: 'name', title: 'Name', width: 170, dataType: undefined },
        { field: 'category', title: 'Category', width: 140, dataType: undefined },
        { field: 'price', title: 'Price', width: 110, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: 110, dataType: 'number' as const },
        { field: 'rating', title: 'Rating', width: 100, dataType: 'number' as const },
        { field: 'created', title: 'Created', width: 130, dataType: 'date' as const },
        { field: 'active', title: 'Active', width: 100, dataType: 'boolean' as const }
    ];
    readonly status = computed(() => {
        if (this.phase() === 'generating') return \`Making rows in a worker: \${Math.round(this.progress() * 100)}%\`;

        if (this.phase() === 'idle') return 'Press Make 10,000,000 rows to create the rows. They take about 320 MB of browser memory.';

        return this.grid()?.computing() ? 'Sorting or filtering in a worker. The rows on screen stay until the result is ready.' : 'Ready';
    });
    readonly memory = computed(() => {
        const data = this.source();

        if (!data) return null;

        const bytes = bytesOf(data);

        return \`\${Math.round(bytes / 1e6)} MB of typed arrays hold \${ROWS.toLocaleString('en-US')} rows of 8 columns (\${Math.round(bytes / ROWS)} bytes a row, no row object exists). The grid adds one 4 byte index per row for the order on show: \${Math.round((ROWS * 4) / 1e6)} MB.\`;
    });

    private worker: Worker | null = null;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.worker?.terminate());
    }

    start(): void {
        this.phase.set('generating');

        const url = URL.createObjectURL(new Blob([\`(\${generate.toString()})()\`], { type: 'text/javascript' }));
        const worker = (this.worker = new Worker(url));

        worker.onmessage = (event: MessageEvent<Generated | { progress: number }>) => {
            if ('progress' in event.data) {
                this.progress.set(event.data.progress);

                return;
            }

            this.source.set(toSource(event.data));
            this.phase.set('ready');
            worker.terminate();
            URL.revokeObjectURL(url);
        };

        worker.postMessage({ rows: ROWS });
    }

    last(): void {
        void this.grid()?.scrollToRow(ROWS - 1);
    }
}`
    };
}
