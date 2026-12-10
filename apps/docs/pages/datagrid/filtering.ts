import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgFilteringOverviewDoc } from '@/doc/datagrid/sections/filtering/overview-doc';
import { DgFilteringAccessibilityDoc } from '@/doc/datagrid/sections/filtering/accessibility-doc';
import { DgFilteringColumnFilterDoc } from '@/doc/datagrid/sections/filtering/column-filter-doc';
import { DgFilteringEmptyDoc } from '@/doc/datagrid/sections/filtering/empty-doc';
import { DgFilteringFilterMenuDoc } from '@/doc/datagrid/sections/filtering/filter-menu-doc';
import { DgFilteringFilterRowDoc } from '@/doc/datagrid/sections/filtering/filter-row-doc';
import { DgFilteringFindReplaceDoc } from '@/doc/datagrid/sections/filtering/find-replace-doc';
import { DgFilteringGlobalFilterDoc } from '@/doc/datagrid/sections/filtering/global-filter-doc';
import { DgFilteringMatchModesDoc } from '@/doc/datagrid/sections/filtering/match-modes-doc';
import { DgFilteringModelDoc } from '@/doc/datagrid/sections/filtering/model-doc';
import { DgFilteringQueryDoc } from '@/doc/datagrid/sections/filtering/query-doc';
import { DgFilteringSetFilterDoc } from '@/doc/datagrid/sections/filtering/set-filter-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Filtering - Optimus UI"
        header="DataGrid - Filtering"
        description="Narrow the rows of the grid with a search box, a filter in each column, a list of values or a query, and pick the one that fits the question users ask."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridFilteringDemo {
    docs = [
        { id: 'overview', label: 'Filtering', component: DgFilteringOverviewDoc },
        { id: 'accessibility', label: 'Filter Accessibility', component: DgFilteringAccessibilityDoc },
        { id: 'column-filter', label: 'Custom Column Filter', component: DgFilteringColumnFilterDoc },
        { id: 'empty', label: 'Empty State', component: DgFilteringEmptyDoc },
        { id: 'filter-menu', label: 'Filter Menu', component: DgFilteringFilterMenuDoc },
        { id: 'filter-row', label: 'Filter Row', component: DgFilteringFilterRowDoc },
        { id: 'find-replace', label: 'Find and Replace', component: DgFilteringFindReplaceDoc },
        { id: 'global-filter', label: 'Global Filter', component: DgFilteringGlobalFilterDoc },
        { id: 'match-modes', label: 'Match Modes', component: DgFilteringMatchModesDoc },
        { id: 'model', label: 'Filters as a Model', component: DgFilteringModelDoc },
        { id: 'query', label: 'Filter Query', component: DgFilteringQueryDoc },
        { id: 'set-filter', label: 'Set Filter', component: DgFilteringSetFilterDoc }
    ];
}
