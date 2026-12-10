import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesOrderManagementDoc } from '@/doc/datagrid/sections/examples/order-management-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Order Management - Optimus UI"
        header="DataGrid - Order Management"
        description="A million orders that live on a server: the grid asks for the rows it shows, sends every sort and filter with the request, and keeps a bounded cache of what came back."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesOrderManagementDemo {
    docs = [{ id: 'order-management', label: 'Order Management', component: DgExamplesOrderManagementDoc }];
}
