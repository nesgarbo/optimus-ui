import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesBrandedInvoicesDoc } from '@/doc/datagrid/sections/examples/branded-invoices-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Branded Invoices - Optimus UI"
        header="DataGrid - Branded Invoices"
        description="Two thousand invoices in Arabic from right to left or in German from left to right, with column titles, dates and amounts in the chosen language, on an unstyled grid drawn in the colors of the page."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesBrandedInvoicesDemo {
    docs = [{ id: 'branded-invoices', label: 'Branded Invoices', component: DgExamplesBrandedInvoicesDoc }];
}
