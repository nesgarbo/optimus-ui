import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgMoreChartsDoc } from '@/doc/datagrid/sections/more/charts-doc';
import { DgMoreInfiniteDoc } from '@/doc/datagrid/sections/more/infinite-doc';
import { DgMoreMotionDoc } from '@/doc/datagrid/sections/more/motion-doc';
import { DgMoreStatePersistenceDoc } from '@/doc/datagrid/sections/more/state-persistence-doc';
import { DgMoreStatusBarDoc } from '@/doc/datagrid/sections/more/status-bar-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid More Features - Optimus UI" header="DataGrid - More Features" description="DataGrid More Features." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridMoreDemo {
    docs = [
        { id: 'charts', label: 'Charts in Cells', component: DgMoreChartsDoc },
        { id: 'infinite', label: 'Infinite Scroll', component: DgMoreInfiniteDoc },
        { id: 'motion', label: 'Motion', component: DgMoreMotionDoc },
        { id: 'state-persistence', label: 'State Persistence', component: DgMoreStatePersistenceDoc },
        { id: 'status-bar', label: 'Status Bar', component: DgMoreStatusBarDoc }
    ];
}
