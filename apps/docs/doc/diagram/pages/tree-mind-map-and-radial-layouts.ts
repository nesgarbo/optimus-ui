import { TreeMindMapAndRadialLayoutsUsageDoc } from '@/doc/diagram/tree-mind-map-and-radial-layouts/usage-doc';
import { TreeMindMapAndRadialLayoutsOrganizationTreeDoc } from '@/doc/diagram/tree-mind-map-and-radial-layouts/organization-tree-doc';
import { TreeMindMapAndRadialLayoutsMindMapDoc } from '@/doc/diagram/tree-mind-map-and-radial-layouts/mind-map-doc';
import { TreeMindMapAndRadialLayoutsRadialTreeDoc } from '@/doc/diagram/tree-mind-map-and-radial-layouts/radial-tree-doc';
import { TreeMindMapAndRadialLayoutsSharedOptionsDoc } from '@/doc/diagram/tree-mind-map-and-radial-layouts/shared-options-doc';

/**
 * Page "Tree, Mind Map and Radial Layouts" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/tree-mind-map-and-radial-layouts/`.
 */
export const TREE_MIND_MAP_AND_RADIAL_LAYOUTS_PAGE = {
    id: 'tree-mind-map-and-radial-layouts',
    label: 'Tree, Mind Map and Radial Layouts',
    group: 'layouts',
    description: 'Use separate rooted-forest arrangements for organizations, two-sided ideas and generation rings.',
    children: [
        { id: 'tree-mind-map-and-radial-layouts-usage', label: 'Usage', component: TreeMindMapAndRadialLayoutsUsageDoc },
        { id: 'tree-mind-map-and-radial-layouts-organization-tree', label: 'Organization tree', component: TreeMindMapAndRadialLayoutsOrganizationTreeDoc },
        { id: 'tree-mind-map-and-radial-layouts-mind-map', label: 'Mind map', component: TreeMindMapAndRadialLayoutsMindMapDoc },
        { id: 'tree-mind-map-and-radial-layouts-radial-tree', label: 'Radial tree', component: TreeMindMapAndRadialLayoutsRadialTreeDoc },
        { id: 'tree-mind-map-and-radial-layouts-shared-options', label: 'Shared options and constraints', component: TreeMindMapAndRadialLayoutsSharedOptionsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
