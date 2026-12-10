import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgAiOverviewDoc } from '@/doc/datagrid/sections/ai/overview-doc';
import { DgAiAiColumnsDoc } from '@/doc/datagrid/sections/ai/ai-columns-doc';
import { DgAiAskTheGridDoc } from '@/doc/datagrid/sections/ai/ask-the-grid-doc';
import { DgAiModelConnectionDoc } from '@/doc/datagrid/sections/ai/model-connection-doc';
import { DgAiWhyHiddenDoc } from '@/doc/datagrid/sections/ai/why-hidden-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid AI - Optimus UI" header="DataGrid - AI" description="DataGrid is a compound, plugin-driven data grid." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridAiDemo {
    docs = [
        { id: 'overview', label: 'AI', component: DgAiOverviewDoc },
        { id: 'ai-columns', label: 'AI Columns', component: DgAiAiColumnsDoc },
        { id: 'ask-the-grid', label: 'Ask the Grid', component: DgAiAskTheGridDoc },
        { id: 'model-connection', label: 'Model Connection', component: DgAiModelConnectionDoc },
        { id: 'why-hidden', label: 'Why a Row Is Hidden', component: DgAiWhyHiddenDoc }
    ];
}
