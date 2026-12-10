import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridMatchModeOption, DataGridParts } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-column-filter-demo',
    imports: [DataGridParts, InputNumber, Select, InputText, FormsModule],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a filter per column" [filterDelay]="300">
            <p-data-grid-toolbar ariaLabel="Column filters">
                <p-data-grid-filter field="name">
                    <ng-template pDataGridFilterDef let-value="value" let-set="set" let-clear="clear">
                        <label class="flex flex-wrap items-center gap-2">
                            Name contains
                            <input #filterInput pInputText type="search" [value]="value" (input)="set(filterInput.value)" (keydown.escape)="clear()" />
                        </label>
                    </ng-template>
                </p-data-grid-filter>
                <p-data-grid-filter field="price" [matchModeOptions]="priceModes" class="flex flex-wrap items-center gap-2">
                    <ng-template pDataGridFilterDef let-value="value" let-set="set" let-matchMode="matchMode" let-matchModeOptions="matchModeOptions" let-setMatchMode="setMatchMode">
                        <span id="column-filter-price">Price</span>
                        <p-select [options]="$any(matchModeOptions)" optionLabel="label" optionValue="value" [ngModel]="matchMode" (ngModelChange)="setMatchMode($event)" ariaLabelledBy="column-filter-price" appendTo="body" />
                        <p-inputnumber #box ariaLabel="Price value" [ngModel]="value" (onBlur)="set(box.value())" (onKeyDown)="$event.key === 'Enter' && set(box.value())" [minFractionDigits]="0" [maxFractionDigits]="2" />
                    </ng-template>
                </p-data-grid-filter>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringColumnFilterDemo {
    readonly rows = createProducts(5000);
    readonly priceModes: DataGridMatchModeOption[] = [
        { label: 'Equal to', value: 'equals' },
        { label: 'At least', value: 'gte' },
        { label: 'At most', value: 'lte' }
    ];
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 160, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 120, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', flex: 1, minWidth: 100, dataType: 'number' as const }
    ];
}
