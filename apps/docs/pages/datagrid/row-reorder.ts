import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgRowReorderOverviewDoc } from '@/doc/datagrid/sections/row-reorder/overview-doc';
import { DgRowReorderBetweenGridsDoc } from '@/doc/datagrid/sections/row-reorder/between-grids-doc';
import { DgRowReorderKeyboardDoc } from '@/doc/datagrid/sections/row-reorder/keyboard-doc';
import { DgRowReorderOptionsDoc } from '@/doc/datagrid/sections/row-reorder/options-doc';
import { DgRowReorderTreesDoc } from '@/doc/datagrid/sections/row-reorder/trees-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Row Reordering - Optimus UI"
        header="DataGrid - Row Reordering"
        description="Let users change the order of rows by dragging a handle, with the keyboard or with buttons, and save the new order."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridRowReorderDemo {
    docs = [
        { id: 'overview', label: 'Row Reordering', component: DgRowReorderOverviewDoc },
        { id: 'between-grids', label: 'Between Grids', component: DgRowReorderBetweenGridsDoc },
        { id: 'keyboard', label: 'Keyboard and Buttons', component: DgRowReorderKeyboardDoc },
        { id: 'options', label: 'Options', component: DgRowReorderOptionsDoc },
        { id: 'trees', label: 'Trees', component: DgRowReorderTreesDoc }
    ];
}
