import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgClipboardOverviewDoc } from '@/doc/datagrid/sections/clipboard/overview-doc';
import { DgClipboardCopyDoc } from '@/doc/datagrid/sections/clipboard/copy-doc';
import { DgClipboardFillHandleDoc } from '@/doc/datagrid/sections/clipboard/fill-handle-doc';
import { DgClipboardPasteDoc } from '@/doc/datagrid/sections/clipboard/paste-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Clipboard - Optimus UI"
        header="DataGrid - Clipboard"
        description="Copy cells into a spreadsheet and paste a block from a spreadsheet back, with the keys people already know."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridClipboardDemo {
    docs = [
        { id: 'overview', label: 'Clipboard', component: DgClipboardOverviewDoc },
        { id: 'copy', label: 'Copy', component: DgClipboardCopyDoc },
        { id: 'fill-handle', label: 'Fill Handle', component: DgClipboardFillHandleDoc },
        { id: 'paste', label: 'Paste', component: DgClipboardPasteDoc }
    ];
}
