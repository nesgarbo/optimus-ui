import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesInventoryDoc } from '@/doc/datagrid/sections/examples/inventory-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Inventory Editor - Optimus UI"
        header="DataGrid - Inventory Editor"
        description="Thirty thousand stock items edited with validation, undo and redo, paste from a spreadsheet, pages of a hundred and export."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesInventoryDemo {
    docs = [{ id: 'inventory', label: 'Inventory Editor', component: DgExamplesInventoryDoc }];
}
