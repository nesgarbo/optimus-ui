import { SidebarsAndIndependentPanelsUsageDoc } from '@/doc/diagram/sidebars-and-independent-panels/usage-doc';
import { SidebarsAndIndependentPanelsUiCompositionDoc } from '@/doc/diagram/sidebars-and-independent-panels/ui-composition-doc';
import { SidebarsAndIndependentPanelsReplaceTheStartPanelDoc } from '@/doc/diagram/sidebars-and-independent-panels/replace-the-start-panel-doc';
import { SidebarsAndIndependentPanelsPlaceSharedPartsIndependentlyDoc } from '@/doc/diagram/sidebars-and-independent-panels/place-shared-parts-independently-doc';

/**
 * Page "Sidebars and independent panels" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/sidebars-and-independent-panels/`.
 */
export const SIDEBARS_AND_INDEPENDENT_PANELS_PAGE = {
    id: 'sidebars-and-independent-panels',
    label: 'Sidebars and independent panels',
    group: 'customization',
    description: 'Replace start/end panels, preserve collapsed content and place workspace, search and overview where they belong.',
    children: [
        { id: 'sidebars-and-independent-panels-usage', label: 'Usage', component: SidebarsAndIndependentPanelsUsageDoc },
        { id: 'sidebars-and-independent-panels-ui-composition', label: 'UI Composition', component: SidebarsAndIndependentPanelsUiCompositionDoc },
        { id: 'sidebars-and-independent-panels-replace-the-start-panel', label: 'Replace the start panel', component: SidebarsAndIndependentPanelsReplaceTheStartPanelDoc },
        { id: 'sidebars-and-independent-panels-place-shared-parts-independently', label: 'Place shared parts independently', component: SidebarsAndIndependentPanelsPlaceSharedPartsIndependentlyDoc }
    ] as { id: string; label: string; component: unknown }[]
};
