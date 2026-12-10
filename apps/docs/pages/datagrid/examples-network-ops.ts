import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesNetworkOpsDoc } from '@/doc/datagrid/sections/examples/network-ops-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Network Operations - Optimus UI"
        header="DataGrid - Network Operations"
        description="Twelve thousand ports over fourteen sites. Three hundred of them report traffic, latency and loss every 100 ms, which is 3,000 readings a second, with a trend in each row and links that go down and come back under the feed."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesNetworkOpsDemo {
    docs = [{ id: 'network-ops', label: 'Network Operations', component: DgExamplesNetworkOpsDoc }];
}
