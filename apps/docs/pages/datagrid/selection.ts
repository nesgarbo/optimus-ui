import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgSelectionOverviewDoc } from '@/doc/datagrid/sections/selection/overview-doc';
import { DgSelectionAccessibilityDoc } from '@/doc/datagrid/sections/selection/accessibility-doc';
import { DgSelectionCellsDoc } from '@/doc/datagrid/sections/selection/cells-doc';
import { DgSelectionCheckboxDoc } from '@/doc/datagrid/sections/selection/checkbox-doc';
import { DgSelectionColumnsDoc } from '@/doc/datagrid/sections/selection/columns-doc';
import { DgSelectionLockedDoc } from '@/doc/datagrid/sections/selection/locked-doc';
import { DgSelectionMultipleDoc } from '@/doc/datagrid/sections/selection/multiple-doc';
import { DgSelectionSingleDoc } from '@/doc/datagrid/sections/selection/single-doc';
import { DgSelectionValueDoc } from '@/doc/datagrid/sections/selection/value-doc';
import { DgSelectionWithFeaturesDoc } from '@/doc/datagrid/sections/selection/with-features-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Selection - Optimus UI"
        header="DataGrid - Selection"
        description="Let users pick rows, cells or ranges with a click, a checkbox or the keyboard, and read the result as a value to act on."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridSelectionDemo {
    docs = [
        { id: 'overview', label: 'Selection', component: DgSelectionOverviewDoc },
        { id: 'accessibility', label: 'Selection Accessibility', component: DgSelectionAccessibilityDoc },
        { id: 'cells', label: 'Cells and Ranges', component: DgSelectionCellsDoc },
        { id: 'checkbox', label: 'Checkbox Selection', component: DgSelectionCheckboxDoc },
        { id: 'columns', label: 'Column Selection', component: DgSelectionColumnsDoc },
        { id: 'locked', label: 'Locked Rows', component: DgSelectionLockedDoc },
        { id: 'multiple', label: 'Multiple Selection', component: DgSelectionMultipleDoc },
        { id: 'single', label: 'Single Selection', component: DgSelectionSingleDoc },
        { id: 'value', label: 'Selection Value', component: DgSelectionValueDoc },
        { id: 'with-features', label: 'Selection with Other Features', component: DgSelectionWithFeaturesDoc }
    ];
}
