import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesTableEditorDoc } from '@/doc/datagrid/sections/examples/table-editor-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Table Editor - Optimus UI"
        header="DataGrid - Table Editor"
        description="A Postgres table editor on DataGrid: three related tables, typed cell editors with constraint checks, pending changes with a diff, undo of every step, spreadsheet ranges and fill, a realtime feed, saved views and grouping."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesTableEditorDemo {
    docs = [{ id: 'table-editor', label: 'Table Editor', component: DgExamplesTableEditorDoc }];
}
