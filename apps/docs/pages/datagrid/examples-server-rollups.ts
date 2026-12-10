import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesServerRollupsDoc } from '@/doc/datagrid/sections/examples/server-rollups-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Server Rollups - Optimus UI"
        header="DataGrid - Server Rollups"
        description="Half a million sales kept by a mock server in the page, grouped by region, country and product. The server returns one level of groups at a time with its sums, and the grid asks for the rows of a group only when it opens."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesServerRollupsDemo {
    docs = [{ id: 'server-rollups', label: 'Server Rollups', component: DgExamplesServerRollupsDoc }];
}
