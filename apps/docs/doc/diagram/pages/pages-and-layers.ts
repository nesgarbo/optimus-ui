import { PagesAndLayersCompositionDoc } from '@/doc/diagram/pages-and-layers/composition-doc';
import { PagesAndLayersEditDoc } from '@/doc/diagram/pages-and-layers/edit-doc';
import { PagesAndLayersNavigationDoc } from '@/doc/diagram/pages-and-layers/navigation-doc';
import { PagesAndLayersPlacementDoc } from '@/doc/diagram/pages-and-layers/placement-doc';
import { PagesAndLayersUsageDoc } from '@/doc/diagram/pages-and-layers/usage-doc';

/**
 * Page "Pages and layers" of the Diagram docs (organization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/pages-and-layers/`.
 */
export const PAGES_AND_LAYERS_PAGE = {
    id: 'pages-and-layers',
    label: 'Pages and layers',
    group: 'organization',
    description: 'Place Pages and Layers independently, keep navigation in the host and edit workspace structure through shared commands.',
    children: [
        { id: 'pages-and-layers-usage', label: 'Usage', component: PagesAndLayersUsageDoc },
        { id: 'pages-and-layers-composition', label: 'UI Composition', component: PagesAndLayersCompositionDoc },
        { id: 'pages-and-layers-placement', label: 'Place page navigation and layer management independently', component: PagesAndLayersPlacementDoc },
        { id: 'pages-and-layers-navigation', label: 'Keep navigation separate from saved edits', component: PagesAndLayersNavigationDoc },
        { id: 'pages-and-layers-edit', label: 'Edit page and layer records safely', component: PagesAndLayersEditDoc }
    ] as { id: string; label: string; component: unknown }[]
};
