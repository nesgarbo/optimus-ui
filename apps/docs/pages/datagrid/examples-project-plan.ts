import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesProjectPlanDoc } from '@/doc/datagrid/sections/examples/project-plan-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Project Plan - Optimus UI"
        header="DataGrid - Project Plan"
        description="A launch plan as a tree with a timeline drawn in every row: five phases, twenty-eight tasks and five milestones over sixteen weeks, with dates and progress edited in place and rolled up to each phase."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesProjectPlanDemo {
    docs = [{ id: 'project-plan', label: 'Project Plan', component: DgExamplesProjectPlanDoc }];
}
