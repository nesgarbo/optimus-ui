import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesFleetTelematicsDoc } from '@/doc/datagrid/sections/examples/fleet-telematics-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Delivery Fleet - Optimus UI"
        header="DataGrid - Delivery Fleet"
        description="Five thousand electric vans reporting battery, range and speed while the dispatcher reassigns drivers and writes notes, every edit kept apart from the telemetry."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesFleetTelematicsDemo {
    docs = [{ id: 'fleet-telematics', label: 'Delivery Fleet', component: DgExamplesFleetTelematicsDoc }];
}
