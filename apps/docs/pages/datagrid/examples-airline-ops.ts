import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesAirlineOpsDoc } from '@/doc/datagrid/sections/examples/airline-ops-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Airline Operations Board - Optimus UI"
        header="DataGrid - Airline Operations Board"
        description="One day of flights under grouped Departure and Arrival headers. A clock moves the board, the cancelled and most delayed flights stay pinned under the header, and the crew fill the last columns."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesAirlineOpsDemo {
    docs = [{ id: 'airline-ops', label: 'Airline Operations Board', component: DgExamplesAirlineOpsDoc }];
}
