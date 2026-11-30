import { OverlayTemplatesUsageDoc } from '@/doc/diagram/overlay-templates/usage-doc';
import { OverlayTemplatesReplaceAHandleMenuAndTooltipDoc } from '@/doc/diagram/overlay-templates/replace-a-handle-menu-and-tooltip-doc';
import { OverlayTemplatesUseTheSuppliedOverlayPresentationDoc } from '@/doc/diagram/overlay-templates/use-the-supplied-overlay-presentation-doc';
import { OverlayTemplatesRespectCoordinateAndVisibilityOwnershipDoc } from '@/doc/diagram/overlay-templates/respect-coordinate-and-visibility-ownership-doc';
import { OverlayTemplatesKeepMenuAndCommandBehaviorIntactDoc } from '@/doc/diagram/overlay-templates/keep-menu-and-command-behavior-intact-doc';

/**
 * Page "Overlay templates" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/overlay-templates/`.
 */
export const OVERLAY_TEMPLATES_PAGE = {
    id: 'overlay-templates',
    label: 'Overlay templates',
    group: 'customization',
    description: 'Replace selection handles, context menus, tooltips and inspector presentation while retaining runtime placement and focus.',
    children: [
        { id: 'overlay-templates-usage', label: 'Usage', component: OverlayTemplatesUsageDoc },
        { id: 'overlay-templates-replace-a-handle-menu-and-tooltip', label: 'Replace a handle, menu and tooltip', component: OverlayTemplatesReplaceAHandleMenuAndTooltipDoc },
        { id: 'overlay-templates-use-the-supplied-overlay-presentation', label: 'Use the supplied overlay presentation', component: OverlayTemplatesUseTheSuppliedOverlayPresentationDoc },
        { id: 'overlay-templates-respect-coordinate-and-visibility-ownership', label: 'Respect coordinate and visibility ownership', component: OverlayTemplatesRespectCoordinateAndVisibilityOwnershipDoc },
        { id: 'overlay-templates-keep-menu-and-command-behavior-intact', label: 'Keep menu and command behavior intact', component: OverlayTemplatesKeepMenuAndCommandBehaviorIntactDoc }
    ] as { id: string; label: string; component: unknown }[]
};
