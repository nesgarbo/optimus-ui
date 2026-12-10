import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesAgentTracesDoc } from '@/doc/datagrid/sections/examples/agent-traces-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Agent Trace Explorer - Optimus UI"
        header="DataGrid - Agent Trace Explorer"
        description="Agent runs as a tree of spans on a shared timeline, with tokens, cost and the input and output of each span."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesAgentTracesDemo {
    docs = [{ id: 'agent-traces', label: 'Agent Trace Explorer', component: DgExamplesAgentTracesDoc }];
}
