import { HierarchicalLayoutUsageDoc } from '@/doc/diagram/hierarchical-layout/usage-doc';
import { HierarchicalLayoutDirectedGraphDoc } from '@/doc/diagram/hierarchical-layout/directed-graph-doc';
import { HierarchicalLayoutOptionsDoc } from '@/doc/diagram/hierarchical-layout/options-doc';
import { HierarchicalLayoutContainerScopeDoc } from '@/doc/diagram/hierarchical-layout/container-scope-doc';
import { HierarchicalLayoutOutcomesDoc } from '@/doc/diagram/hierarchical-layout/outcomes-doc';

/**
 * Page "Hierarchical Layout" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/hierarchical-layout/`.
 */
export const HIERARCHICAL_LAYOUT_PAGE = {
    id: 'hierarchical-layout',
    label: 'Hierarchical Layout',
    group: 'layouts',
    description: 'Rank a directed graph, reserve measured spacing and arrange a page or a rigid container scope.',
    children: [
        { id: 'hierarchical-layout-usage', label: 'Usage', component: HierarchicalLayoutUsageDoc },
        { id: 'hierarchical-layout-directed-graph', label: 'Arrange a directed graph', component: HierarchicalLayoutDirectedGraphDoc },
        { id: 'hierarchical-layout-options', label: 'Set direction, gaps and order', component: HierarchicalLayoutOptionsDoc },
        { id: 'hierarchical-layout-container-scope', label: 'Arrange one expanded container', component: HierarchicalLayoutContainerScopeDoc },
        { id: 'hierarchical-layout-outcomes', label: 'Read outcomes and preserve the graph', component: HierarchicalLayoutOutcomesDoc }
    ] as { id: string; label: string; component: unknown }[]
};
