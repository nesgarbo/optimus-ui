import { TreeShakingEditorPartsDoc } from '@/doc/diagram/tree-shaking/editor-parts-doc';
import { TreeShakingImportDoc } from '@/doc/diagram/tree-shaking/import-doc';
import { TreeShakingMeasuredDoc } from '@/doc/diagram/tree-shaking/measured-doc';
import { TreeShakingRouteLevelLoadingDoc } from '@/doc/diagram/tree-shaking/route-level-loading-doc';
import { TreeShakingSingleEntryDoc } from '@/doc/diagram/tree-shaking/single-entry-doc';

/**
 * Page "Tree Shaking" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/tree-shaking/`.
 */
export const TREE_SHAKING_PAGE = {
    id: 'tree-shaking',
    label: 'Tree Shaking',
    group: 'reference',
    description: 'Choose base parts, the single entry point and lazy routes for the diagram feature.',
    children: [
        { id: 'tree-shaking-import', label: 'Import', component: TreeShakingImportDoc },
        { id: 'tree-shaking-single-entry', label: 'One entry point', component: TreeShakingSingleEntryDoc },
        { id: 'tree-shaking-measured', label: 'What was measured', component: TreeShakingMeasuredDoc },
        { id: 'tree-shaking-editor-parts', label: 'Editor parts', component: TreeShakingEditorPartsDoc },
        { id: 'tree-shaking-route-level-loading', label: 'Route-Level Loading', component: TreeShakingRouteLevelLoadingDoc }
    ] as { id: string; label: string; component: unknown }[]
};
