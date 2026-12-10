import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesRiskRiskCubeDemo } from '../../demos/examples-risk-risk-cube-demo';

@Component({
    selector: 'dg-examples-risk-cube-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesRiskRiskCubeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-risk-cube-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="risk-cube-try-it">Try it</h3>
            <ol>
                <li>Scroll down and sideways; Position and Desk stay at the left edge.</li>
                <li>Type <i>2008-09</i> in the search to jump to a day.</li>
                <li>Drag over a block of cells; the status bar shows the sum and average of the block.</li>
                <li>Press a day in the header to sort by that day.</li>
            </ol>
            <h3 id="risk-cube-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="overview" class="doc-link">Virtualization</a> for the rows and columns.</li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="many-columns" class="doc-link">Many columns</a> for the days.</li>
                <li>Large data for the positions.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">Status bar</a> for the block statistics.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesRiskCubeDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ColumnarSource, createColumnarSource, type DataGridColumnDef, type DataGridExportResult, type DataGridKey, DataGridParts, type DataGridRoot, type DataGridSelection, DataGridUIModule, downloadDataGridExport, EMPTY_SELECTION, exportPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';

const POSITIONS = 2_000_000;
const COLUMNS = 16_384;
const FIRST_DAY = Date.UTC(1964, 1, 10);
const DESKS = ['Rates', 'Credit', 'FX', 'Equities', 'Commodities', 'Emerging Markets', 'Structured', 'Treasury'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'AUD', 'CAD', 'SEK'];
const TENORS = ['3M', '6M', '1Y', '2Y', '5Y', '10Y', '30Y'];
const PRODUCTS = ['IRS', 'Govt bond', 'FX forward', 'CDS', 'Equity swap', 'Futures', 'Swaption', 'Repo'];
const BOOKS = DESKS.flatMap((desk) => [1, 2, 3, 4, 5].map((n) => \`\${desk.slice(0, 3).toUpperCase()}-\${String(n).padStart(2, '0')}\`));
const INSTRUMENTS = CURRENCIES.flatMap((currency) => PRODUCTS.flatMap((product) => TENORS.map((tenor) => \`\${currency} \${product} \${tenor}\`)));

function mix(a: number, b: number): number {
    let h = Math.imul(a ^ Math.imul(b + 1, 0x9e3779b1), 0x85ebca6b);

    h ^= h >>> 15;
    h = Math.imul(h, 0xc2b2ae35);

    return (h ^ (h >>> 13)) >>> 0;
}

function profitAndLoss(id: number, day: number, notional: number): number {
    const a = mix(id, day) / 0xffffffff;
    const b = mix(day, id + 7) / 0xffffffff;

    return Math.round(notional * 0.0009 * (a + b - 1));
}

function positions(): ColumnarSource {
    const id = new Int32Array(POSITIONS);
    const desk = new Uint8Array(POSITIONS);
    const book = new Uint8Array(POSITIONS);
    const instrument = new Uint16Array(POSITIONS);
    const currency = new Uint8Array(POSITIONS);
    const notional = new Float64Array(POSITIONS);

    for (let i = 0; i < POSITIONS; i++) {
        const picked = mix(i, 11) % INSTRUMENTS.length;

        id[i] = i + 1;
        book[i] = mix(i, 3) % BOOKS.length;
        desk[i] = Math.floor(book[i] / 5);
        instrument[i] = picked;
        currency[i] = Math.floor(picked / (PRODUCTS.length * TENORS.length));
        notional[i] = (1 + (mix(i, 5) % 500)) * 100_000;
    }

    return createColumnarSource(
        POSITIONS,
        {
            id: { type: 'number', values: id },
            desk: { type: 'string', codes: desk, dictionary: DESKS },
            book: { type: 'string', codes: book, dictionary: BOOKS },
            instrument: { type: 'string', codes: instrument, dictionary: INSTRUMENTS },
            currency: { type: 'string', codes: currency, dictionary: CURRENCIES },
            notional: { type: 'number', values: notional }
        },
        { validateCodes: false }
    );
}

const WHOLE = { maximumFractionDigits: 0 };
const BASE: DataGridColumnDef[] = [
    { field: 'id', header: 'Position', dataType: 'number', width: 100, frozen: 'start' },
    { field: 'desk', header: 'Desk', width: 150, frozen: 'start' },
    { field: 'book', header: 'Book', width: 100 },
    { field: 'instrument', header: 'Instrument', width: 180 },
    { field: 'currency', header: 'Ccy', width: 72 },
    { field: 'notional', header: 'Notional', dataType: 'number', width: 132, align: 'end', format: WHOLE }
];

@Component({
    selector: 'data-grid-risk-cube-demo',
    imports: [DataGridParts, DataGridUIModule, ButtonDirective, InputText],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="source"
            dataKey="id"
            [columns]="columns"
            [plugins]="plugins"
            ariaLabel="Two million positions and their profit and loss on every business day since 1964"
            selectionUnit="range"
            selectionMode="multiple"
            [(selection)]="selection"
            (activeCellChange)="active.set($event?.key ?? null)"
            density="compact"
        >
            <div class="bar">
                <p-data-grid-column-toggle [limit]="8" class="days">
                    <ng-template pDataGridColumnToggleDef let-toggle>
                        <input #queryInput pInputText type="search" pSize="small" placeholder="Find a day, such as 2008-09" aria-label="Find a day" [value]="toggle.query" (input)="toggle.setQuery(queryInput.value)" />
                        @if (toggle.query) {
                            <span class="found" aria-live="polite">{{ toggle.matched }} days</span>
                            @for (column of toggle.shown; track column.field) {
                                <button pButton type="button" severity="secondary" [text]="true" size="small" (click)="grid.focusCell(active() ?? 1, column.field)">{{ column.header }}</button>
                            }
                        }
                    </ng-template>
                </p-data-grid-column-toggle>
                <button pButton type="button" severity="secondary" [outlined]="true" size="small" [attr.aria-disabled]="selection().ranges.length === 0" (click)="exportRange(grid)">
                    <i class="pi pi-file-export" aria-hidden="true"></i> Export the selected range
                </button>
            </div>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 520px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (field of grid.headerColumns(); track $index) {
                                <p-data-grid-thead-cell [field]="field">
                                    <p-data-grid-sort>
                                        <ng-template pDataGridSortDef let-order="order" let-priority="priority">
                                            <p-data-grid-thead-title>{{ titles.get(field) }}</p-data-grid-thead-title>
                                            @if (order === 1) {
                                                <p-data-grid-sort-indicator match="asc"><i class="pi pi-sort-up" aria-hidden="true"></i></p-data-grid-sort-indicator>
                                            } @else if (order === -1) {
                                                <p-data-grid-sort-indicator match="desc"><i class="pi pi-sort-down" aria-hidden="true"></i></p-data-grid-sort-indicator>
                                            }
                                            @if (priority !== null) {
                                                <p-data-grid-sort-priority />
                                            }
                                        </ng-template>
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        :host {
            font-variant-numeric: tabular-nums;
        }

        .bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
            padding: 0.5rem 0.75rem;
            border-bottom: 1px solid var(--p-data-grid-border-color);
        }

        .days {
            display: flex;
            flex: 1 1 20rem;
            align-items: center;
            gap: 0.25rem;
            min-inline-size: 0;
            overflow-x: auto;
            scrollbar-width: thin;
        }

        .days input {
            flex: 0 1 14rem;
            min-inline-size: 10rem;
        }

        .days > :not(input) {
            flex: none;
            white-space: nowrap;
        }

        .found {
            color: var(--p-data-grid-muted-text-color);
            margin-inline: 0.5rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RiskCubeDemo {
    readonly plugins = [exportPlugin()];
    readonly source = positions();
    readonly columns: DataGridColumnDef[] = [
        ...BASE,
        ...Array.from({ length: COLUMNS - BASE.length }, (_, day): DataGridColumnDef => {
            const date = new Date(FIRST_DAY + (Math.floor(day / 5) * 7 + (day % 5)) * 86_400_000).toISOString().slice(0, 10);

            return {
                field: \`d\${date}\`,
                header: date,
                dataType: 'number',
                width: 110,
                align: 'end',
                format: WHOLE,
                valueGetter: (row: unknown) => profitAndLoss((row as { id: number }).id, day, (row as { notional: number }).notional)
            };
        })
    ];
    readonly titles = new Map(this.columns.map((column) => [column.field, column.header ?? column.field]));
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly active = signal<DataGridKey | null>(null);

    async exportRange(grid: DataGridRoot): Promise<void> {
        if (this.selection().ranges.length === 0) return;

        const result: DataGridExportResult | null = await grid.exportCSV({ scope: 'selection', fileName: 'risk-range' });

        if (result) downloadDataGridExport(result);
    }
}`
    };
}
