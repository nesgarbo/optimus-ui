import { VirtualizationBudgetsDoc } from '@/doc/diagram/virtualization/budgets-doc';
import { VirtualizationConnectorOrderDoc } from '@/doc/diagram/virtualization/connector-order-doc';
import { VirtualizationDetailsDoc } from '@/doc/diagram/virtualization/details-doc';
import { VirtualizationLargeDoc } from '@/doc/diagram/virtualization/large-doc';
import { VirtualizationOptionsDoc } from '@/doc/diagram/virtualization/options-doc';
import { VirtualizationUsageDoc } from '@/doc/diagram/virtualization/usage-doc';

/**
 * Page "Virtualization" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/virtualization/`.
 */
export const VIRTUALIZATION_PAGE = {
    id: 'virtualization',
    label: 'Virtualization',
    group: 'interaction',
    description: 'Navigate a 1,000-node graph with aggregate overview geometry and rich detail on demand.',
    children: [
        { id: 'virtualization-usage', label: 'Usage', component: VirtualizationUsageDoc },
        { id: 'virtualization-large', label: 'Navigate a 1,000-node graph', component: VirtualizationLargeDoc },
        { id: 'virtualization-options', label: 'Limit rich views', component: VirtualizationOptionsDoc },
        { id: 'virtualization-details', label: 'Options, focus and measurement', component: VirtualizationDetailsDoc },
        { id: 'virtualization-budgets', label: 'Choose budgets for your application', component: VirtualizationBudgetsDoc },
        { id: 'virtualization-connector-order', label: 'Connector order across detail levels', component: VirtualizationConnectorOrderDoc }
    ] as { id: string; label: string; component: unknown }[]
};
