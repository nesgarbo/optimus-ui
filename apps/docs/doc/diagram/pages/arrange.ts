import { ArrangeUsageDoc } from '@/doc/diagram/arrange/usage-doc';
import { ArrangeAlignAndDistributeSeveralNodesDoc } from '@/doc/diagram/arrange/align-and-distribute-several-nodes-doc';
import { ArrangeChangeStackingDuplicateOrDeleteDoc } from '@/doc/diagram/arrange/change-stacking-duplicate-or-delete-doc';

/**
 * Page "Arrange" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/arrange/`.
 */
export const ARRANGE_PAGE = {
    id: 'arrange',
    label: 'Arrange',
    group: 'interaction',
    description: 'Align or distribute selected nodes, change stacking, and duplicate or remove a graph with Undo.',
    children: [
        { id: 'arrange-usage', label: 'Usage', component: ArrangeUsageDoc },
        { id: 'arrange-align-and-distribute-several-nodes', label: 'Align and distribute several nodes', component: ArrangeAlignAndDistributeSeveralNodesDoc },
        { id: 'arrange-change-stacking-duplicate-or-delete', label: 'Change stacking, duplicate or delete', component: ArrangeChangeStackingDuplicateOrDeleteDoc }
    ] as { id: string; label: string; component: unknown }[]
};
