import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgPaginationOverviewDoc } from '@/doc/datagrid/sections/pagination/overview-doc';
import { DgPaginationPaginatorDoc } from '@/doc/datagrid/sections/pagination/paginator-doc';
import { DgPaginationRowIndicesDoc } from '@/doc/datagrid/sections/pagination/row-indices-doc';
import { DgPaginationServerDoc } from '@/doc/datagrid/sections/pagination/server-doc';
import { DgPaginationWithFeaturesDoc } from '@/doc/datagrid/sections/pagination/with-features-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Pagination - Optimus UI"
        header="DataGrid - Pagination"
        description="Show a large table one page at a time, with a paginator that sits under the grid and a page number that can be bound."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridPaginationDemo {
    docs = [
        { id: 'overview', label: 'Pagination', component: DgPaginationOverviewDoc },
        { id: 'paginator', label: 'Paginator', component: DgPaginationPaginatorDoc },
        { id: 'row-indices', label: 'Row Indices', component: DgPaginationRowIndicesDoc },
        { id: 'server', label: 'Server Pages', component: DgPaginationServerDoc },
        { id: 'with-features', label: 'Pages and Other Features', component: DgPaginationWithFeaturesDoc }
    ];
}
