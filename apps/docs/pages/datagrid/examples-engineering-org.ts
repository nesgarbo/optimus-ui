import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesEngineeringOrgDoc } from '@/doc/datagrid/sections/examples/engineering-org-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Engineering Organization - Optimus UI"
        header="DataGrid - Engineering Organization"
        description="Four departments, eleven teams and seventy people as one tree, with headcount and budget rolled up to every team and department and twelve weeks of velocity drawn in every row."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesEngineeringOrgDemo {
    docs = [{ id: 'engineering-org', label: 'Engineering Organization', component: DgExamplesEngineeringOrgDoc }];
}
