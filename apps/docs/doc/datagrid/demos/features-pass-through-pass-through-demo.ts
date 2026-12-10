import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRootPassThrough } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-pass-through-demo',
    imports: [DataGridParts, FormsModule, Checkbox],
    standalone: true,
    template: `
        <div class="mb-3">
            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="styled()" (ngModelChange)="styled.set($event)" /> Pass attributes, classes and styles to the parts</label>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with pass through" [pt]="styled() ? pt : undefined" [ptOptions]="ptOptions">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="150"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220" [pt]="{ root: { 'data-own': 'name-header' } }"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    styles: `
        :host ::ng-deep .pt-header-cell {
            color: light-dark(var(--p-blue-700), var(--p-blue-300));
        }

        :host ::ng-deep .pt-row[data-index] {
            font-style: italic;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPassThroughPassThroughDemo {
    readonly rows: Product[] = createProducts(200);
    readonly styled = signal(true);
    readonly ptOptions = { mergeProps: false };
    readonly pt: DataGridRootPassThrough = {
        root: { 'data-theme': 'compact' },
        theadCell: { class: 'pt-header-cell', 'data-pt': 'theadCell' },
        row: ({ instance }) => ({ class: 'pt-row', 'data-pt-part': instance ? 'row' : 'none' }),
        cell: { style: { letterSpacing: '0.01em' } },
        table: { 'data-pt-demo': 'table' }
    };
}
