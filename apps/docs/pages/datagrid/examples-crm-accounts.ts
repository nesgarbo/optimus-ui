import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesCrmAccountsDoc } from '@/doc/datagrid/sections/examples/crm-accounts-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid CRM Accounts - Optimus UI"
        header="DataGrid - CRM Accounts"
        description="Fifty thousand accounts with grouping and aggregates, cell editing with validation, filters in the toolbar, saved views, pages and a status bar, built from the preset parts."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesCrmAccountsDemo {
    docs = [{ id: 'crm-accounts', label: 'CRM Accounts', component: DgExamplesCrmAccountsDoc }];
}
