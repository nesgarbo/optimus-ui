import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgRowsOverviewDoc } from '@/doc/datagrid/sections/rows/overview-doc';
import { DgRowsContextMenuDoc } from '@/doc/datagrid/sections/rows/context-menu-doc';
import { DgRowsEventsDoc } from '@/doc/datagrid/sections/rows/events-doc';
import { DgRowsNamesDoc } from '@/doc/datagrid/sections/rows/names-doc';
import { DgRowsNotesDoc } from '@/doc/datagrid/sections/rows/notes-doc';
import { DgRowsRowNumbersDoc } from '@/doc/datagrid/sections/rows/row-numbers-doc';
import { DgRowsStylingDoc } from '@/doc/datagrid/sections/rows/styling-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Rows - Optimus UI"
        header="DataGrid - Rows"
        description="A row is written once as a template and drawn for every row of data in view; this section covers what can be done with the rows once they are on screen."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridRowsDemo {
    docs = [
        { id: 'overview', label: 'Rows', component: DgRowsOverviewDoc },
        { id: 'context-menu', label: 'Context Menu', component: DgRowsContextMenuDoc },
        { id: 'events', label: 'Row Events', component: DgRowsEventsDoc },
        { id: 'names', label: 'Accessible Names', component: DgRowsNamesDoc },
        { id: 'notes', label: 'Cell Notes', component: DgRowsNotesDoc },
        { id: 'row-numbers', label: 'Row Numbers', component: DgRowsRowNumbersDoc },
        { id: 'styling', label: 'Gridlines and Stripes', component: DgRowsStylingDoc }
    ];
}
