import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgPivotOverviewDoc } from '@/doc/datagrid/sections/pivot/overview-doc';
import { DgPivotExportLimitsDoc } from '@/doc/datagrid/sections/pivot/export-limits-doc';
import { DgPivotFieldsDoc } from '@/doc/datagrid/sections/pivot/fields-doc';
import { DgPivotOptionsDoc } from '@/doc/datagrid/sections/pivot/options-doc';
import { DgPivotPanelDoc } from '@/doc/datagrid/sections/pivot/panel-doc';
import { DgPivotSortFilterDoc } from '@/doc/datagrid/sections/pivot/sort-filter-doc';
import { DgPivotTextsDoc } from '@/doc/datagrid/sections/pivot/texts-doc';
import { DgPivotTotalsDoc } from '@/doc/datagrid/sections/pivot/totals-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Pivot - Optimus UI" header="DataGrid - Pivot" description="Summarize rows in a cross table: one field down the side, another across the top, and a total in every cell." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridPivotDemo {
    docs = [
        { id: 'overview', label: 'Pivot', component: DgPivotOverviewDoc },
        { id: 'export-limits', label: 'Pivot Export and Limits', component: DgPivotExportLimitsDoc },
        { id: 'fields', label: 'Pivot Rows, Columns and Values', component: DgPivotFieldsDoc },
        { id: 'options', label: 'Pivot Options and API', component: DgPivotOptionsDoc },
        { id: 'panel', label: 'Pivot Panel and Header', component: DgPivotPanelDoc },
        { id: 'sort-filter', label: 'Sorting and Filtering a Pivot', component: DgPivotSortFilterDoc },
        { id: 'texts', label: 'Pivot Texts and Direction', component: DgPivotTextsDoc },
        { id: 'totals', label: 'Pivot Totals and Subtotals', component: DgPivotTotalsDoc }
    ];
}
