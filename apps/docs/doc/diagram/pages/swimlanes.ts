import { SwimlanesGesturesDoc } from '@/doc/diagram/swimlanes/gestures-doc';
import { SwimlanesLanesPhasesDoc } from '@/doc/diagram/swimlanes/lanes-phases-doc';
import { SwimlanesOrientationDoc } from '@/doc/diagram/swimlanes/orientation-doc';
import { SwimlanesTransferDoc } from '@/doc/diagram/swimlanes/transfer-doc';
import { SwimlanesUsageDoc } from '@/doc/diagram/swimlanes/usage-doc';

/**
 * Page "Swimlanes" of the Diagram docs (organization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/swimlanes/`.
 */
export const SWIMLANES_PAGE = {
    id: 'swimlanes',
    label: 'Swimlanes',
    group: 'organization',
    description: 'Create pools with lanes and phases, edit their layout, and transfer content through swimlane commands.',
    children: [
        { id: 'swimlanes-usage', label: 'Usage', component: SwimlanesUsageDoc },
        { id: 'swimlanes-orientation', label: 'Start with a pool and its lanes', component: SwimlanesOrientationDoc },
        { id: 'swimlanes-lanes-phases', label: 'Size, reorder and collapse lanes; edit phases', component: SwimlanesLanesPhasesDoc },
        { id: 'swimlanes-transfer', label: 'Transfer content and remove deliberately', component: SwimlanesTransferDoc },
        { id: 'swimlanes-gestures', label: 'Use the same commands for canvas gestures', component: SwimlanesGesturesDoc }
    ] as { id: string; label: string; component: unknown }[]
};
