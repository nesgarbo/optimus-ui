import { ToolbarAndActionsUsageDoc } from '@/doc/diagram/toolbar-and-actions/usage-doc';
import { ToolbarAndActionsUiCompositionDoc } from '@/doc/diagram/toolbar-and-actions/ui-composition-doc';
import { ToolbarAndActionsShareCommandStateAcrossControlsDoc } from '@/doc/diagram/toolbar-and-actions/share-command-state-across-controls-doc';
import { ToolbarAndActionsPlaceIndividualControlsDoc } from '@/doc/diagram/toolbar-and-actions/place-individual-controls-doc';
import { ToolbarAndActionsBindViewPreferencesToTheirOwnerDoc } from '@/doc/diagram/toolbar-and-actions/bind-view-preferences-to-their-owner-doc';
import { ToolbarAndActionsChooseActionSurfacesDeliberatelyDoc } from '@/doc/diagram/toolbar-and-actions/choose-action-surfaces-deliberately-doc';

/**
 * Page "Toolbar and actions" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/toolbar-and-actions/`.
 */
export const TOOLBAR_AND_ACTIONS_PAGE = {
    id: 'toolbar-and-actions',
    label: 'Toolbar and actions',
    group: 'customization',
    description: 'Compose toolbar, view controls, selection actions and menus around shared commands.',
    children: [
        { id: 'toolbar-and-actions-usage', label: 'Usage', component: ToolbarAndActionsUsageDoc },
        { id: 'toolbar-and-actions-ui-composition', label: 'UI Composition', component: ToolbarAndActionsUiCompositionDoc },
        { id: 'toolbar-and-actions-share-command-state-across-controls', label: 'Share command state across controls', component: ToolbarAndActionsShareCommandStateAcrossControlsDoc },
        { id: 'toolbar-and-actions-place-individual-controls', label: 'Place individual controls', component: ToolbarAndActionsPlaceIndividualControlsDoc },
        { id: 'toolbar-and-actions-bind-view-preferences-to-their-owner', label: 'Bind view preferences to their owner', component: ToolbarAndActionsBindViewPreferencesToTheirOwnerDoc },
        { id: 'toolbar-and-actions-choose-action-surfaces-deliberately', label: 'Choose action surfaces deliberately', component: ToolbarAndActionsChooseActionSurfacesDeliberatelyDoc }
    ] as { id: string; label: string; component: unknown }[]
};
