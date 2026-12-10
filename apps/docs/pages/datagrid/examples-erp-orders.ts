import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesErpOrdersDoc } from '@/doc/datagrid/sections/examples/erp-orders-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid ERP Orders - Optimus UI"
        header="DataGrid - ERP Orders"
        description="Five thousand sales orders with one to forty lines each. The lines of an order are edited in a grid inside its row, a quantity or a discount out of range is refused, and the order total follows every saved edit."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesErpOrdersDemo {
    docs = [{ id: 'erp-orders', label: 'ERP Orders', component: DgExamplesErpOrdersDoc }];
}
