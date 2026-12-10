import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { OverviewDoc } from '@/doc/datagrid/overview-doc';
import { DgGettingStartedSetupDoc } from '@/doc/datagrid/sections/getting-started/setup-doc';
import { DgGettingStartedDataGridUiDoc } from '@/doc/datagrid/sections/getting-started/data-grid-ui-doc';
import { DgGettingStartedFirstGridDoc } from '@/doc/datagrid/sections/getting-started/first-grid-doc';
import { DgGettingStartedArchitectureDoc } from '@/doc/datagrid/sections/getting-started/architecture-doc';
import { DgGettingStartedLlmsDoc } from '@/doc/datagrid/sections/getting-started/llms-doc';
import { DgGettingStartedPartsAndDirectivesDoc } from '@/doc/datagrid/sections/getting-started/parts-and-directives-doc';
import { DgGettingStartedTypedRowsDoc } from '@/doc/datagrid/sections/getting-started/typed-rows-doc';
import { DgGettingStartedTestingDoc } from '@/doc/datagrid/sections/getting-started/testing-doc';
import { DgGettingStartedBrowserSupportDoc } from '@/doc/datagrid/sections/getting-started/browser-support-doc';
import { DgGettingStartedServerSideRenderingDoc } from '@/doc/datagrid/sections/getting-started/server-side-rendering-doc';
import { DgGettingStartedFaqDoc } from '@/doc/datagrid/sections/getting-started/faq-doc';
import { DgGettingStartedPhonesAndTouchDoc } from '@/doc/datagrid/sections/getting-started/phones-and-touch-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Getting Started - Optimus UI" header="DataGrid - Getting Started" description="DataGrid Getting Started." [docs]="docs" [apiDocs]="['DataGrid']" themeDocs="datagrid"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridGettingStartedDemo {
    docs = [
        { id: 'overview', label: 'Overview', component: OverviewDoc },
        { id: 'setup', label: 'Setup', component: DgGettingStartedSetupDoc },
        { id: 'data-grid-ui', label: 'Ready-made Grid', component: DgGettingStartedDataGridUiDoc },
        { id: 'first-grid', label: 'Quick Start', component: DgGettingStartedFirstGridDoc },
        { id: 'architecture', label: 'Architecture', component: DgGettingStartedArchitectureDoc },
        { id: 'llms', label: 'LLMs', component: DgGettingStartedLlmsDoc },
        { id: 'parts-and-directives', label: 'Composition', component: DgGettingStartedPartsAndDirectivesDoc },
        { id: 'typed-rows', label: 'Typed Rows', component: DgGettingStartedTypedRowsDoc },
        { id: 'testing', label: 'Testing', component: DgGettingStartedTestingDoc },
        { id: 'browser-support', label: 'Browser Support', component: DgGettingStartedBrowserSupportDoc },
        { id: 'server-side-rendering', label: 'SSR and Lifecycle', component: DgGettingStartedServerSideRenderingDoc },
        { id: 'faq', label: 'FAQ', component: DgGettingStartedFaqDoc },
        { id: 'phones-and-touch', label: 'Responsive Behavior', component: DgGettingStartedPhonesAndTouchDoc }
    ];
}
