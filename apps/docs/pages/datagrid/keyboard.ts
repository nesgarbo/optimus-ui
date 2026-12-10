import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgKeyboardOverviewDoc } from '@/doc/datagrid/sections/keyboard/overview-doc';
import { DgKeyboardFocusDoc } from '@/doc/datagrid/sections/keyboard/focus-doc';
import { DgKeyboardKeysDoc } from '@/doc/datagrid/sections/keyboard/keys-doc';
import { DgKeyboardStructuresDoc } from '@/doc/datagrid/sections/keyboard/structures-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Keyboard - Optimus UI"
        header="DataGrid - Keyboard"
        description="The grid is a single tab stop: Tab enters it once, arrow keys move between cells, and Enter or F2 enters a cell."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridKeyboardDemo {
    docs = [
        { id: 'overview', label: 'Keyboard', component: DgKeyboardOverviewDoc },
        { id: 'focus', label: 'Focus', component: DgKeyboardFocusDoc },
        { id: 'keys', label: 'Keys', component: DgKeyboardKeysDoc },
        { id: 'structures', label: 'Groups, Trees and RTL', component: DgKeyboardStructuresDoc }
    ];
}
