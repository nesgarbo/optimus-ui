import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, DataGridUICellDef, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { Tag } from '@openng/optimus-ui/tag';
import { createProducts, STOCK_SEVERITY, type Product } from '../data/products';

@Component({
    selector: 'data-grid-custom-cell-demo',
    imports: [DataGridUI, DataGridUICellDef, Tag],
    standalone: true,
    template: `
        <p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products with a status tag and a checkbox column" height="380px" selectionMode="multiple" checkboxSelection>
            <ng-template pDataGridUICellDef="status" [pDataGridUICellDefOf]="rows" let-cell>
                <p-tag [value]="cell.formatted" [severity]="severity[cell.formatted]" />
            </ng-template>
        </p-data-grid-ui>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgGettingStartedOneTagCustomCellDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly columns: DataGridUIColumn<Product>[] = ['code', 'name', 'category', { field: 'price', dataType: 'number', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } }, { field: 'status', header: 'Stock status' }];
    readonly severity = STOCK_SEVERITY;
}
