import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgSortingOverviewDoc } from '@/doc/datagrid/sections/sorting/overview-doc';
import { DgSortingAccessibilityDoc } from '@/doc/datagrid/sections/sorting/accessibility-doc';
import { DgSortingComparatorDoc } from '@/doc/datagrid/sections/sorting/comparator-doc';
import { DgSortingControlledDoc } from '@/doc/datagrid/sections/sorting/controlled-doc';
import { DgSortingIndicatorsDoc } from '@/doc/datagrid/sections/sorting/indicators-doc';
import { DgSortingLargeDataDoc } from '@/doc/datagrid/sections/sorting/large-data-doc';
import { DgSortingMultipleDoc } from '@/doc/datagrid/sections/sorting/multiple-doc';
import { DgSortingNullOrderDoc } from '@/doc/datagrid/sections/sorting/null-order-doc';
import { DgSortingRemovableDoc } from '@/doc/datagrid/sections/sorting/removable-doc';
import { DgSortingWithFeaturesDoc } from '@/doc/datagrid/sections/sorting/with-features-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Sorting - Optimus UI"
        header="DataGrid - Sorting"
        description="Let users order the rows by clicking a column header, with a sort button, an indicator and the sort state exposed to screen readers."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridSortingDemo {
    docs = [
        { id: 'overview', label: 'Sorting', component: DgSortingOverviewDoc },
        { id: 'accessibility', label: 'Sort Accessibility', component: DgSortingAccessibilityDoc },
        { id: 'comparator', label: 'Custom Comparator', component: DgSortingComparatorDoc },
        { id: 'controlled', label: 'Controlled Sort', component: DgSortingControlledDoc },
        { id: 'indicators', label: 'Custom Indicators', component: DgSortingIndicatorsDoc },
        { id: 'large-data', label: 'Sorting Large Data', component: DgSortingLargeDataDoc },
        { id: 'multiple', label: 'Multiple Columns', component: DgSortingMultipleDoc },
        { id: 'null-order', label: 'Empty Values and Locale', component: DgSortingNullOrderDoc },
        { id: 'removable', label: 'Removable Sort', component: DgSortingRemovableDoc },
        { id: 'with-features', label: 'Sorting with Other Features', component: DgSortingWithFeaturesDoc }
    ];
}
