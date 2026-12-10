import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgServerSideOverviewDoc } from '@/doc/datagrid/sections/server-side/overview-doc';
import { DgServerSideLoadingDoc } from '@/doc/datagrid/sections/server-side/loading-doc';
import { DgServerSideCachingDoc } from '@/doc/datagrid/sections/server-side/caching-doc';
import { DgServerSideLimitsDoc } from '@/doc/datagrid/sections/server-side/limits-doc';
import { DgServerSideTransactionsDoc } from '@/doc/datagrid/sections/server-side/transactions-doc';
import { DgServerSideOdataDoc } from '@/doc/datagrid/sections/server-side/odata-doc';
import { DgServerSideWithFeaturesDoc } from '@/doc/datagrid/sections/server-side/with-features-doc';
import { DgServerSideGroupingDoc } from '@/doc/datagrid/sections/server-side/grouping-doc';
import { DgServerSideTreeDoc } from '@/doc/datagrid/sections/server-side/tree-doc';
import { DgServerSidePivotDoc } from '@/doc/datagrid/sections/server-side/pivot-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Server-side Data - Optimus UI" header="DataGrid - Server-side Data" description="DataGrid is a compound, plugin-driven data grid." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridServerSideDemo {
    docs = [
        { id: 'overview', label: 'Server-side Data', component: DgServerSideOverviewDoc },
        { id: 'loading', label: 'Loading Rows and Errors', component: DgServerSideLoadingDoc },
        { id: 'caching', label: 'Blocks, Cancellation and Caching', component: DgServerSideCachingDoc },
        { id: 'limits', label: 'Server-side Limits', component: DgServerSideLimitsDoc },
        { id: 'transactions', label: 'Changes from the Server', component: DgServerSideTransactionsDoc },
        { id: 'odata', label: 'A Source for an OData Service', component: DgServerSideOdataDoc },
        { id: 'with-features', label: 'Server Data with Selection, Editing and Export', component: DgServerSideWithFeaturesDoc },
        { id: 'grouping', label: 'Grouping on the Server', component: DgServerSideGroupingDoc },
        { id: 'tree', label: 'Tree on the Server', component: DgServerSideTreeDoc },
        { id: 'pivot', label: 'Pivot on the Server', component: DgServerSidePivotDoc }
    ];
}
