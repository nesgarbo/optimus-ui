import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridColumnDef, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

const SOURCES: ReadonlyArray<readonly [keyof Product, DataGridColumnDef['dataType']?]> = [
    ['code'],
    ['name'],
    ['category'],
    ['brand'],
    ['price', 'number'],
    ['cost', 'number'],
    ['quantity', 'number'],
    ['rating', 'number'],
    ['status'],
    ['warehouse'],
    ['country'],
    ['city']
];

function wideColumns(count: number): DataGridColumnDef<Product>[] {
    return [
        { field: 'id', header: 'Id', dataType: 'number', width: 90, frozen: 'start' },
        ...Array.from({ length: count - 1 }, (_, i) => {
            const [source, dataType] = SOURCES[i % SOURCES.length];
            const copy = Math.floor(i / SOURCES.length);

            return { field: `${source}_${copy}`, header: `${source} ${copy + 1}`, dataType, width: 120, valueGetter: (row: Product) => row[source] };
        })
    ];
}

@Component({
    selector: 'data-grid-wide-columns-demo',
    imports: [DataGridParts, ButtonDirective, Checkbox, FormsModule, InputText],
    standalone: true,
    template: `
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="16,384 columns" [columns]="columns">
            <p-data-grid-column-toggle [limit]="12" class="flex flex-wrap items-center gap-2 mb-3">
                <ng-template pDataGridColumnToggleDef let-toggle>
                    <input #queryInput pInputText type="search" pSize="small" placeholder="Search 16,384 columns" aria-label="Search columns" [value]="toggle.query" (input)="toggle.setQuery(queryInput.value)" />
                    <button pButton type="button" severity="secondary" [outlined]="true" size="small" (click)="toggle.hideAll($event)">Hide found</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" size="small" (click)="toggle.showAll($event)">Show found</button>
                    <span class="more text-muted-color" aria-live="polite">{{ toggle.more || toggle.matched + ' found' }}</span>
                    <div class="flex flex-wrap content-start gap-x-4 gap-y-1 basis-full min-h-14" role="group" aria-label="Columns found">
                        @for (column of toggle.shown; track column.field) {
                            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="toggle.isVisible(column.field)" (onChange)="toggle.toggle($event.originalEvent, column.field)" /> {{ column.header }}</label>
                        }
                    </div>
                </ng-template>
            </p-data-grid-column-toggle>
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (field of grid.headerColumns(); track $index) {
                                <p-data-grid-thead-cell [field]="field">
                                    <p-data-grid-thead-title>{{ titles.get(field) }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsWideColumnsDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly columns = wideColumns(16_384);
    readonly titles = new Map(this.columns.map((column) => [column.field, column.header]));
}
