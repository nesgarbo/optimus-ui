import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesPortScheduleDoc } from '@/doc/datagrid/sections/examples/port-schedule-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Port Schedule - Optimus UI"
        header="DataGrid - Port Schedule"
        description="About two hundred vessel calls of one week across three terminals, under grouped arrival, berth and departure headers. A clock moves every call from approach to sailing, and each call shows its crane productivity hour by hour."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesPortScheduleDemo {
    docs = [{ id: 'port-schedule', label: 'Port Schedule', component: DgExamplesPortScheduleDoc }];
}
