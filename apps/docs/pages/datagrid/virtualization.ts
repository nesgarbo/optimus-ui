import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgVirtualizationOverviewDoc } from '@/doc/datagrid/sections/virtualization/overview-doc';
import { DgVirtualizationManyColumnsDoc } from '@/doc/datagrid/sections/virtualization/many-columns-doc';
import { DgVirtualizationManyRowsDoc } from '@/doc/datagrid/sections/virtualization/many-rows-doc';
import { DgVirtualizationTestingDoc } from '@/doc/datagrid/sections/virtualization/testing-doc';
import { DgVirtualizationVariableHeightDoc } from '@/doc/datagrid/sections/virtualization/variable-height-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Virtualization - Optimus UI"
        header="DataGrid - Virtualization"
        description="The grid draws only the rows and columns in view, so a long list scrolls at the same speed as a short one; the one thing it needs is a height."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridVirtualizationDemo {
    docs = [
        { id: 'overview', label: 'Scrolling and Virtualization', component: DgVirtualizationOverviewDoc },
        { id: 'many-columns', label: 'Scrolling Thousands of Columns', component: DgVirtualizationManyColumnsDoc },
        { id: 'many-rows', label: 'Million Rows', component: DgVirtualizationManyRowsDoc },
        { id: 'testing', label: 'Virtual Rows in Tests', component: DgVirtualizationTestingDoc },
        { id: 'variable-height', label: 'Variable Row Height', component: DgVirtualizationVariableHeightDoc }
    ];
}
