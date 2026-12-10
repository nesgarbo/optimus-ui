import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesDeploymentsDoc } from '@/doc/datagrid/sections/examples/deployments-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Deployments - Optimus UI"
        header="DataGrid - Deployments"
        description="Four thousand builds streaming from queued to ready or error, each with its commit and author, and redeploy, roll back and promote on the row. A second grid totals thirty days of cost and requests for every project by team."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesDeploymentsDemo {
    docs = [{ id: 'deployments', label: 'Deployments', component: DgExamplesDeploymentsDoc }];
}
