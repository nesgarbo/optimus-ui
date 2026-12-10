import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { Avatar } from '@openng/optimus-ui/avatar';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { CATEGORY_ICON, createProducts, STOCK_SEVERITY, type Product } from '../data/products';

@Component({
    selector: 'data-grid-cards-demo',
    imports: [DataGridParts, CurrencyPipe, Avatar, Tag, IconField, InputIcon, InputText],
    standalone: true,
    template: `
        <label class="flex items-center gap-2 mb-3">
            Search
            <p-iconfield>
                <p-inputicon><i class="pi pi-search" aria-hidden="true"></i></p-inputicon>
                <input #queryInput pInputText type="search" (input)="query = queryInput.value" />
            </p-iconfield>
        </label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products as cards" [rowHeight]="88" [globalFilter]="query" [globalFilterFields]="['name', 'category', 'brand']" [sort]="[{ field: 'name', order: 1 }]">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead [visuallyHidden]="true">
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="140">
                                <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="60">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="90">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" [colSpan]="3">
                                <span class="card flex h-full items-center gap-4">
                                    <p-avatar [label]="categoryIcon[item.category]" shape="square" size="large" aria-hidden="true" />
                                    <span class="flex flex-col flex-1">
                                        <strong>{{ item.name }}</strong>
                                        <span class="text-sm text-muted-color">{{ item.category }} by {{ item.brand }}</span>
                                    </span>
                                    <span class="flex flex-col items-end gap-1">
                                        <span class="font-semibold">{{ item.price | currency: 'USD' }}</span>
                                        <p-tag [value]="item.status" [severity]="severity[item.status]" />
                                    </span>
                                </span>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsCardsDemo {
    readonly rows: Product[] = createProducts(3000);
    readonly categoryIcon = CATEGORY_ICON;
    readonly severity = STOCK_SEVERITY;
    query = '';
}
