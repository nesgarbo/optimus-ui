import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgTreeOverviewDoc } from '@/doc/datagrid/sections/tree/overview-doc';
import { DgTreeLazyDoc } from '@/doc/datagrid/sections/tree/lazy-doc';
import { DgTreeNestedChildrenDoc } from '@/doc/datagrid/sections/tree/nested-children-doc';
import { DgTreeSelectionDoc } from '@/doc/datagrid/sections/tree/selection-doc';
import { DgTreeSortFilterDoc } from '@/doc/datagrid/sections/tree/sort-filter-doc';
import { DgTreeWithFeaturesDoc } from '@/doc/datagrid/sections/tree/with-features-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Tree - Optimus UI" header="DataGrid - Tree" description="Show rows that have parents as a tree of folders and children that open and close, with columns that stay aligned." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridTreeDemo {
    docs = [
        { id: 'overview', label: 'Tree', component: DgTreeOverviewDoc },
        { id: 'lazy', label: 'Lazy Loading', component: DgTreeLazyDoc },
        { id: 'nested-children', label: 'Nested Children', component: DgTreeNestedChildrenDoc },
        { id: 'selection', label: 'Pagination and Selection', component: DgTreeSelectionDoc },
        { id: 'sort-filter', label: 'Sort and Filter', component: DgTreeSortFilterDoc },
        { id: 'with-features', label: 'Tree with Other Features', component: DgTreeWithFeaturesDoc }
    ];
}
