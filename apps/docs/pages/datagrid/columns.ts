import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgColumnsOverviewDoc } from '@/doc/datagrid/sections/columns/overview-doc';
import { DgColumnsApiPerformanceDoc } from '@/doc/datagrid/sections/columns/api-performance-doc';
import { DgColumnsColumnsAsDataDoc } from '@/doc/datagrid/sections/columns/columns-as-data-doc';
import { DgColumnsFormattingDoc } from '@/doc/datagrid/sections/columns/formatting-doc';
import { DgColumnsFrozenDoc } from '@/doc/datagrid/sections/columns/frozen-doc';
import { DgColumnsGroupMoveDoc } from '@/doc/datagrid/sections/columns/group-move-doc';
import { DgColumnsGroupsDoc } from '@/doc/datagrid/sections/columns/groups-doc';
import { DgColumnsHeaderDoc } from '@/doc/datagrid/sections/columns/header-doc';
import { DgColumnsMetadataDoc } from '@/doc/datagrid/sections/columns/metadata-doc';
import { DgColumnsReorderDoc } from '@/doc/datagrid/sections/columns/reorder-doc';
import { DgColumnsResizeDoc } from '@/doc/datagrid/sections/columns/resize-doc';
import { DgColumnsSavingLayoutDoc } from '@/doc/datagrid/sections/columns/saving-layout-doc';
import { DgColumnsSizingDoc } from '@/doc/datagrid/sections/columns/sizing-doc';
import { DgColumnsToggleDoc } from '@/doc/datagrid/sections/columns/toggle-doc';
import { DgColumnsTreeDoc } from '@/doc/datagrid/sections/columns/tree-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Columns - Optimus UI"
        header="DataGrid - Columns"
        description="A column is a header cell with a field: it names the data the column shows and sets how that data is sized, sorted, aligned and formatted."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridColumnsDemo {
    docs = [
        { id: 'overview', label: 'Columns', component: DgColumnsOverviewDoc },
        { id: 'api-performance', label: 'API and Performance', component: DgColumnsApiPerformanceDoc },
        { id: 'columns-as-data', label: 'Columns as Data', component: DgColumnsColumnsAsDataDoc },
        { id: 'formatting', label: 'Formatting', component: DgColumnsFormattingDoc },
        { id: 'frozen', label: 'Frozen Columns', component: DgColumnsFrozenDoc },
        { id: 'group-move', label: 'Move and Resize Groups', component: DgColumnsGroupMoveDoc },
        { id: 'groups', label: 'Column Groups', component: DgColumnsGroupsDoc },
        { id: 'header', label: 'Header Options', component: DgColumnsHeaderDoc },
        { id: 'metadata', label: 'Columns from Metadata', component: DgColumnsMetadataDoc },
        { id: 'reorder', label: 'Reorder', component: DgColumnsReorderDoc },
        { id: 'resize', label: 'Resize', component: DgColumnsResizeDoc },
        { id: 'saving-layout', label: 'Column Layout', component: DgColumnsSavingLayoutDoc },
        { id: 'sizing', label: 'Sizing', component: DgColumnsSizingDoc },
        { id: 'toggle', label: 'Show and Hide', component: DgColumnsToggleDoc },
        { id: 'tree', label: 'Column Tree', component: DgColumnsTreeDoc }
    ];
}
