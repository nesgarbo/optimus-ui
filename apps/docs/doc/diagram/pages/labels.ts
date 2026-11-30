import { LabelsUsageDoc } from '@/doc/diagram/labels/usage-doc';
import { LabelsBasicAndMultipleLabelsDoc } from '@/doc/diagram/labels/basic-and-multiple-labels-doc';
import { LabelsAddUpdateOrRemoveDoc } from '@/doc/diagram/labels/add-update-or-remove-doc';
import { LabelsNodeAlignmentAndRotationDoc } from '@/doc/diagram/labels/node-alignment-and-rotation-doc';
import { LabelsConnectorPathPlacementDoc } from '@/doc/diagram/labels/connector-path-placement-doc';
import { LabelsMultilineTextAndClippingDoc } from '@/doc/diagram/labels/multiline-text-and-clipping-doc';
import { LabelsControlsAndResetDoc } from '@/doc/diagram/labels/controls-and-reset-doc';
import { LabelsLabelStackingDoc } from '@/doc/diagram/labels/label-stacking-doc';

/**
 * Page "Labels" of the Diagram docs (nodes). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/labels/`.
 */
export const LABELS_PAGE = {
    id: 'labels',
    label: 'Labels',
    group: 'nodes',
    description: 'Add and edit node or connector labels, align text, and position labels along a connector path.',
    children: [
        { id: 'labels-usage', label: 'Usage', component: LabelsUsageDoc },
        { id: 'labels-basic-and-multiple-labels', label: 'Basic and multiple labels', component: LabelsBasicAndMultipleLabelsDoc },
        { id: 'labels-add-update-or-remove', label: 'Add, update or remove', component: LabelsAddUpdateOrRemoveDoc },
        { id: 'labels-node-alignment-and-rotation', label: 'Node alignment and rotation', component: LabelsNodeAlignmentAndRotationDoc },
        { id: 'labels-connector-path-placement', label: 'Connector path placement', component: LabelsConnectorPathPlacementDoc },
        { id: 'labels-multiline-text-and-clipping', label: 'Multiline text and clipping', component: LabelsMultilineTextAndClippingDoc },
        { id: 'labels-controls-and-reset', label: 'Controls and reset', component: LabelsControlsAndResetDoc },
        { id: 'labels-label-stacking', label: 'Label stacking', component: LabelsLabelStackingDoc }
    ] as { id: string; label: string; component: unknown }[]
};
