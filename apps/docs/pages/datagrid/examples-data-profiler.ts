import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesDataProfilerDoc } from '@/doc/datagrid/sections/examples/data-profiler-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Data Profiler - Optimus UI"
        header="DataGrid - Data Profiler"
        description="One million card payments with a distribution for every column above the grid. Press a bar to filter, and every other distribution redraws over the rows that pass. A button loads ten million rows."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesDataProfilerDemo {
    docs = [{ id: 'data-profiler', label: 'Data Profiler', component: DgExamplesDataProfilerDoc }];
}
