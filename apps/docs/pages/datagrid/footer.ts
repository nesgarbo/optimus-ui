import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgFooterOverviewDoc } from '@/doc/datagrid/sections/footer/overview-doc';
import { DgFooterFooterRowsDoc } from '@/doc/datagrid/sections/footer/footer-rows-doc';
import { DgFooterGroupFooterDoc } from '@/doc/datagrid/sections/footer/group-footer-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Footer - Optimus UI" header="DataGrid - Footer" description="Put custom content above and under the grid, and add totals rows to the table itself." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridFooterDemo {
    docs = [
        { id: 'overview', label: 'Footer', component: DgFooterOverviewDoc },
        { id: 'footer-rows', label: 'Footer Rows', component: DgFooterFooterRowsDoc },
        { id: 'group-footer', label: 'Group Footers', component: DgFooterGroupFooterDoc }
    ];
}
