import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesIcuMonitorDoc } from '@/doc/datagrid/sections/examples/icu-monitor-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid ICU Monitor - Optimus UI"
        header="DataGrid - ICU Monitor"
        description="Three hospitals, their wards and every bed as a tree, the vitals of each patient read twice a second with the last thirty seconds drawn beside them, and alarms to acknowledge."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesIcuMonitorDemo {
    docs = [{ id: 'icu-monitor', label: 'ICU Monitor', component: DgExamplesIcuMonitorDoc }];
}
