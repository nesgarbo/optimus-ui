import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgLargeDataOverviewDoc } from '@/doc/datagrid/sections/large-data/overview-doc';
import { DgLargeDataWorkerDoc } from '@/doc/datagrid/sections/large-data/worker-doc';
import { DgLargeDataArrowDoc } from '@/doc/datagrid/sections/large-data/arrow-doc';
import { DgLargeDataFindingRowsDoc } from '@/doc/datagrid/sections/large-data/finding-rows-doc';
import { DgLargeDataMeasurementsDoc } from '@/doc/datagrid/sections/large-data/measurements-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Large Data - Optimus UI" header="DataGrid - Large Data" description="DataGrid is a compound, plugin-driven data grid." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridLargeDataDemo {
    docs = [
        { id: 'overview', label: 'Large Data', component: DgLargeDataOverviewDoc },
        { id: 'worker', label: 'Sorting and Filtering in a Worker', component: DgLargeDataWorkerDoc },
        { id: 'arrow', label: 'Apache Arrow', component: DgLargeDataArrowDoc },
        { id: 'finding-rows', label: 'Row Lookup by Key', component: DgLargeDataFindingRowsDoc },
        { id: 'measurements', label: 'Large Data Measurements', component: DgLargeDataMeasurementsDoc }
    ];
}
