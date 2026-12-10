import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesTrainingJobsDoc } from '@/doc/datagrid/sections/examples/training-jobs-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Training Job Queue - Optimus UI"
        header="DataGrid - Training Job Queue"
        description="Four hundred training jobs over three GPU fleets, their loss and GPU load drawn live, a drag that reorders the queue, a priority and a note edited in place, and undo over the edits alone."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesTrainingJobsDemo {
    docs = [{ id: 'training-jobs', label: 'Training Job Queue', component: DgExamplesTrainingJobsDoc }];
}
