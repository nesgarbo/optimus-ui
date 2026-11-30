import { ApiApiDoc } from '@/doc/diagram/api/api-doc';
import { ApiConnectorPaintOrderDoc } from '@/doc/diagram/api/connector-paint-order-doc';
import { ApiExportContractsDoc } from '@/doc/diagram/api/export-contracts-doc';
import { ApiImportDoc } from '@/doc/diagram/api/import-doc';
import { ApiNamingDoc } from '@/doc/diagram/api/naming-doc';
import { ApiOwningWorkflowDoc } from '@/doc/diagram/api/owning-workflow-doc';
import { ApiPartBindingsDoc } from '@/doc/diagram/api/part-bindings-doc';
import { ApiRootBindingsDoc } from '@/doc/diagram/api/root-bindings-doc';
import { ApiStoreHelperDoc } from '@/doc/diagram/api/store-helper-doc';
import { ApiViewportBindingsDoc } from '@/doc/diagram/api/viewport-bindings-doc';

/**
 * Page "API" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/api/`.
 */
export const API_PAGE = {
    id: 'api',
    label: 'API',
    group: 'reference',
    description: 'Public Diagram exports, bindings, methods and portable contracts.',
    children: [
        { id: 'api-import', label: 'Import', component: ApiImportDoc },
        { id: 'api-api', label: 'API', component: ApiApiDoc },
        { id: 'api-root-bindings', label: 'Root bindings and readable state', component: ApiRootBindingsDoc },
        { id: 'api-viewport-bindings', label: 'Viewport bindings', component: ApiViewportBindingsDoc },
        { id: 'api-part-bindings', label: 'Bindings of the other parts', component: ApiPartBindingsDoc },
        { id: 'api-export-contracts', label: 'Rendered export contracts', component: ApiExportContractsDoc },
        { id: 'api-naming', label: 'Component names and record names', component: ApiNamingDoc },
        { id: 'api-store-helper', label: 'Initial-model helper', component: ApiStoreHelperDoc },
        { id: 'api-owning-workflow', label: 'Find the owning workflow', component: ApiOwningWorkflowDoc },
        { id: 'api-connector-paint-order', label: 'Connector paint order', component: ApiConnectorPaintOrderDoc }
    ] as { id: string; label: string; component: unknown }[]
};
