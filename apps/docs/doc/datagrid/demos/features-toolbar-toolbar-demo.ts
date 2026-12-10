import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridDensity, DataGridParts, DataGridSelectionCheckboxUI, DataGridSortIconsUI, exportPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-toolbar-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts, FormsModule, DecimalPipe, ButtonDirective, Checkbox, InputText, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with a toolbar" selectionMode="multiple" [(density)]="density">
            <p-data-grid-toolbar ariaLabel="Grid tools">
                <ng-template
                    pDataGridToolbarDef
                    let-globalFilter="globalFilter"
                    let-setGlobalFilter="setGlobalFilter"
                    let-density="density"
                    let-setDensity="setDensity"
                    let-columns="columns"
                    let-isVisible="isVisible"
                    let-toggle="toggle"
                    let-rowCount="rowCount"
                    let-selectedRows="selectedRows"
                    let-exportCSV="exportCSV"
                >
                    <label class="flex items-center gap-2">
                        Search
                        <input pInputText type="search" [ngModel]="globalFilter" (ngModelChange)="setGlobalFilter($event)" />
                    </label>
                    <span class="text-sm text-muted-color">{{ rowCount | number }} {{ rowCount === 1 ? 'row' : 'rows' }}, {{ selectedRows | number }} selected</span>
                    <span class="flex-1"></span>
                    <div role="group" aria-label="Density" class="inline-flex flex-wrap gap-1">
                        @for (option of densities; track option) {
                            <button pButton type="button" severity="secondary" [outlined]="density !== option" [attr.aria-pressed]="density === option" (click)="setDensity(option)">{{ option }}</button>
                        }
                    </div>
                    <details class="relative">
                        <summary pButton severity="secondary" [outlined]="true">Columns</summary>
                        <div class="items">
                            @for (column of columns; track column.field) {
                                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="isVisible(column.field)" (onChange)="toggle($event.originalEvent, column.field)" /> {{ column.header }}</label>
                            }
                        </div>
                    </details>
                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="exportCSV({ fileName: 'products' }).then(done)">Export CSV</button>
                </ng-template>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="48"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [flex]="column.flex" [minWidth]="column.minWidth">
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
                        <p-data-grid-row *pDataGridRowDef>
                            @for (field of grid.renderedColumns(); track $index) {
                                @if (field === 'select') {
                                    <p-data-grid-cell [field]="field"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                } @else {
                                    <p-data-grid-cell [field]="field" />
                                }
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="mt-3 text-sm" style="min-block-size: 1.5rem" role="status">{{ exported() }}</p>
    `,
    styles: `
        .items {
            position: absolute;
            z-index: 10;
            display: flex;
            flex-direction: column;
            gap: 0.25rem;
            min-width: 10rem;
            margin-block-start: 0.25rem;
            padding: 0.5rem;
            background: var(--p-data-grid-surface);
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-content-border-radius);
            box-shadow: var(--p-overlay-popover-shadow);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesToolbarToolbarDemo {
    readonly plugins = [exportPlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly density = signal<DataGridDensity>('standard');
    readonly densities: DataGridDensity[] = ['compact', 'standard', 'comfortable'];
    readonly exported = signal('');
    readonly columns = [
        { field: 'code', title: 'Code', width: 140, flex: undefined, minWidth: undefined, dataType: undefined },
        { field: 'name', title: 'Name', width: undefined, flex: 2, minWidth: 200, dataType: undefined },
        { field: 'category', title: 'Category', width: undefined, flex: 1, minWidth: 150, dataType: undefined },
        { field: 'price', title: 'Price', width: undefined, flex: 1, minWidth: 120, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: undefined, flex: 1, minWidth: 120, dataType: 'number' as const }
    ];
    readonly done = (result: { fileName: string; rows: number } | null) => this.exported.set(result ? `${result.fileName} is ready with ${result.rows.toLocaleString('en-US')} rows.` : 'No rows to export.');
}
