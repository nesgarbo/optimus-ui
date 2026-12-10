import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgLiveDataOverviewDoc } from '@/doc/datagrid/sections/live-data/overview-doc';
import { DgLiveDataTransactionsDoc } from '@/doc/datagrid/sections/live-data/transactions-doc';
import { DgLiveDataStreamsDoc } from '@/doc/datagrid/sections/live-data/streams-doc';
import { DgLiveDataFlashDoc } from '@/doc/datagrid/sections/live-data/flash-doc';
import { DgLiveDataMovingRowsDoc } from '@/doc/datagrid/sections/live-data/moving-rows-doc';
import { DgLiveDataEverythingDoc } from '@/doc/datagrid/sections/live-data/everything-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Live Data - Optimus UI" header="DataGrid - Live Data" description="DataGrid is a compound, plugin-driven data grid." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridLiveDataDemo {
    docs = [
        { id: 'overview', label: 'Live Data', component: DgLiveDataOverviewDoc },
        { id: 'transactions', label: 'Transactions', component: DgLiveDataTransactionsDoc },
        { id: 'streams', label: 'Streaming Updates', component: DgLiveDataStreamsDoc },
        { id: 'flash', label: 'Flashing Changed Cells', component: DgLiveDataFlashDoc },
        { id: 'moving-rows', label: 'Live Sort and Scroll Position', component: DgLiveDataMovingRowsDoc },
        { id: 'everything', label: 'Live Data With Other Features', component: DgLiveDataEverythingDoc }
    ];
}
