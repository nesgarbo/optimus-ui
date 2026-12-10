import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesStudentRecordsDoc } from '@/doc/datagrid/sections/examples/student-records-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Student Records - Optimus UI"
        header="DataGrid - Student Records"
        description="Six thousand students grouped by program and year, with this term's grades edited against the grade scale, weekly attendance in every row, holds and standing flagged, and the courses under each student."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesStudentRecordsDemo {
    docs = [{ id: 'student-records', label: 'Student Records', component: DgExamplesStudentRecordsDoc }];
}
