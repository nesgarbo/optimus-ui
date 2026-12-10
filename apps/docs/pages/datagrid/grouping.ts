import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgGroupingOverviewDoc } from '@/doc/datagrid/sections/grouping/overview-doc';
import { DgGroupingAggregatesDoc } from '@/doc/datagrid/sections/grouping/aggregates-doc';
import { DgGroupingCustomRowsDoc } from '@/doc/datagrid/sections/grouping/custom-rows-doc';
import { DgGroupingExpandDoc } from '@/doc/datagrid/sections/grouping/expand-doc';
import { DgGroupingGroupFieldDoc } from '@/doc/datagrid/sections/grouping/group-field-doc';
import { DgGroupingGroupPanelDoc } from '@/doc/datagrid/sections/grouping/group-panel-doc';
import { DgGroupingNestedDoc } from '@/doc/datagrid/sections/grouping/nested-doc';
import { DgGroupingStickyDoc } from '@/doc/datagrid/sections/grouping/sticky-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Row Grouping - Optimus UI"
        header="DataGrid - Row Grouping"
        description="Fold rows that share a value in a column under group rows that open and close, with counts and totals."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridGroupingDemo {
    docs = [
        { id: 'overview', label: 'Row Grouping', component: DgGroupingOverviewDoc },
        { id: 'aggregates', label: 'Aggregates', component: DgGroupingAggregatesDoc },
        { id: 'custom-rows', label: 'Custom Group Rows', component: DgGroupingCustomRowsDoc },
        { id: 'expand', label: 'Expand and Collapse', component: DgGroupingExpandDoc },
        { id: 'group-field', label: 'Grouping without Group Rows', component: DgGroupingGroupFieldDoc },
        { id: 'group-panel', label: 'Group Panel', component: DgGroupingGroupPanelDoc },
        { id: 'nested', label: 'Nested Groups', component: DgGroupingNestedDoc },
        { id: 'sticky', label: 'Sticky Group Rows', component: DgGroupingStickyDoc }
    ];
}
