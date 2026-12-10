import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesFleetTelemetryDoc } from '@/doc/datagrid/sections/examples/fleet-telemetry-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Datacenter Telemetry - Optimus UI"
        header="DataGrid - Datacenter Telemetry"
        description="Forty thousand servers grouped by region, hall and rack. Four hundred of them report load, memory and inlet temperature every 100 ms, which is 4,000 readings a second, and every level shows its averages and peaks."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesFleetTelemetryDemo {
    docs = [{ id: 'fleet-telemetry', label: 'Datacenter Telemetry', component: DgExamplesFleetTelemetryDoc }];
}
