import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesParcelNetworkDoc } from '@/doc/datagrid/sections/examples/parcel-network-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Parcel Network - Optimus UI"
        header="DataGrid - Parcel Network"
        description="Half a million shipments in typed arrays, live scan events from the hubs, the time left on every delivery promise, set filters, grouping by hub or service and an exception queue cleared from the rows."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesParcelNetworkDemo {
    docs = [{ id: 'parcel-network', label: 'Parcel Network', component: DgExamplesParcelNetworkDoc }];
}
