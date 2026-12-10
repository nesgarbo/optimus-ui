import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesCaseRecordsDoc } from '@/doc/datagrid/sections/examples/case-records-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Case Records - Optimus UI"
        header="DataGrid - Case Records"
        description="Two hundred thousand agency cases in typed arrays. The clearance level decides which columns show, which values are masked and which cells are locked; every edit goes into an audit history with undo and redo."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesCaseRecordsDemo {
    docs = [{ id: 'case-records', label: 'Case Records', component: DgExamplesCaseRecordsDoc }];
}
