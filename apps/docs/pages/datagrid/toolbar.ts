import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgToolbarOverviewDoc } from '@/doc/datagrid/sections/toolbar/overview-doc';
import { DgToolbarColumnMenuDoc } from '@/doc/datagrid/sections/toolbar/column-menu-doc';
import { DgToolbarColumnToggleDoc } from '@/doc/datagrid/sections/toolbar/column-toggle-doc';
import { DgToolbarCommandsDoc } from '@/doc/datagrid/sections/toolbar/commands-doc';
import { DgToolbarToolbarDoc } from '@/doc/datagrid/sections/toolbar/toolbar-doc';
import { DgToolbarToolPanelDoc } from '@/doc/datagrid/sections/toolbar/tool-panel-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Toolbar - Optimus UI"
        header="DataGrid - Toolbar"
        description="The controls around the grid: a toolbar with search, density, columns and export, a menu on every column, and a status bar with counts and totals."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridToolbarDemo {
    docs = [
        { id: 'overview', label: 'Toolbar and Menus', component: DgToolbarOverviewDoc },
        { id: 'column-menu', label: 'Column Menu', component: DgToolbarColumnMenuDoc },
        { id: 'column-toggle', label: 'Column Toggle', component: DgToolbarColumnToggleDoc },
        { id: 'commands', label: 'Commands', component: DgToolbarCommandsDoc },
        { id: 'toolbar', label: 'Toolbar', component: DgToolbarToolbarDoc },
        { id: 'tool-panel', label: 'Tool Panel', component: DgToolbarToolPanelDoc }
    ];
}
