import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesLogViewerDoc } from '@/doc/datagrid/sections/examples/log-viewer-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Log Viewer - Optimus UI"
        header="DataGrid - Log Viewer"
        description="Ten million log lines from typed arrays: filter by level and service, search the messages, sort any column and jump to the newest line, with the sorting and filtering in a worker."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesLogViewerDemo {
    docs = [{ id: 'log-viewer', label: 'Log Viewer', component: DgExamplesLogViewerDoc }];
}
