import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesPaymentsDeskDoc } from '@/doc/datagrid/sections/examples/payments-desk-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Payments Desk - Optimus UI"
        header="DataGrid - Payments Desk"
        description="Two hundred thousand payments, new ones arriving while the desk works, risk scores and trends in every row, and the reviewer's decisions written back beside the feed."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesPaymentsDeskDemo {
    docs = [{ id: 'payments-desk', label: 'Payments Desk', component: DgExamplesPaymentsDeskDoc }];
}
