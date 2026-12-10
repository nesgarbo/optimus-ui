import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesMissionControlDoc } from '@/doc/datagrid/sections/examples/mission-control-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Mission Control - Optimus UI"
        header="DataGrid - Mission Control"
        description="Six hundred telemetry channels of a launch vehicle, read four times a second and grouped by subsystem. Red and yellow limits, a countdown clock and a trend in every row; channels out of limit wait in an alarm stack until a controller acknowledges them."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesMissionControlDemo {
    docs = [{ id: 'mission-control', label: 'Mission Control', component: DgExamplesMissionControlDoc }];
}
