import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-filter-row-demo',
    imports: [DataGridParts, InputNumber, InputText, FormsModule],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a filter in every header cell" headerRowHeight="auto" [filterDelay]="150">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth" [filterable]="column.filterable">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    <p-data-grid-filter class="block mt-1">
                                        <ng-template pDataGridFilterDef let-value="value" let-set="set" let-clear="clear">
                                            @if (column.dataType === 'number') {
                                                <p-inputnumber
                                                    #box
                                                    [ariaLabel]="'Filter ' + column.title"
                                                    [ngModel]="value ?? null"
                                                    (onBlur)="set(box.value())"
                                                    (onKeyDown)="$event.key === 'Enter' && set(box.value())"
                                                    (keydown.escape)="clear()"
                                                    [maxFractionDigits]="2"
                                                    size="small"
                                                    fluid
                                                />
                                            } @else {
                                                <input #filterInput pInputText type="search" pSize="small" fluid [attr.aria-label]="'Filter ' + column.title" [value]="value ?? ''" (input)="set(filterInput.value)" (keydown.escape)="clear()" />
                                            }
                                        </ng-template>
                                    </p-data-grid-filter>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringFilterRowDemo {
    readonly rows = createProducts(5000);
    readonly columns = [
        { field: 'code', title: 'Code', flex: undefined, minWidth: 100, dataType: undefined, filterable: false },
        { field: 'name', title: 'Name', flex: 2, minWidth: 160, dataType: undefined, filterable: true },
        { field: 'category', title: 'Category', flex: 1, minWidth: 120, dataType: undefined, filterable: true },
        { field: 'price', title: 'Price', flex: 1, minWidth: 120, dataType: 'number' as const, filterable: true }
    ];
}
