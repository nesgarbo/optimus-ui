import { ResizeUsageDoc } from '@/doc/diagram/resize/usage-doc';
import { ResizeBasicResizeDoc } from '@/doc/diagram/resize/basic-resize-doc';
import { ResizeMinimumMaximumAndAspectRatioDoc } from '@/doc/diagram/resize/minimum-maximum-and-aspect-ratio-doc';
import { ResizeRotatedNodesAndConnectedEdgesDoc } from '@/doc/diagram/resize/rotated-nodes-and-connected-edges-doc';
import { ResizeDefaultsAndCancellationDoc } from '@/doc/diagram/resize/defaults-and-cancellation-doc';

/**
 * Page "Resize" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/resize/`.
 */
export const RESIZE_PAGE = {
    id: 'resize',
    label: 'Resize',
    group: 'interaction',
    description: 'Resize nodes with corner handles or numeric dimensions, enforce limits, and preserve rotated geometry.',
    children: [
        { id: 'resize-usage', label: 'Usage', component: ResizeUsageDoc },
        { id: 'resize-basic-resize', label: 'Basic resize', component: ResizeBasicResizeDoc },
        { id: 'resize-minimum-maximum-and-aspect-ratio', label: 'Minimum, maximum and aspect ratio', component: ResizeMinimumMaximumAndAspectRatioDoc },
        { id: 'resize-rotated-nodes-and-connected-edges', label: 'Rotated nodes and connected edges', component: ResizeRotatedNodesAndConnectedEdgesDoc },
        { id: 'resize-defaults-and-cancellation', label: 'Defaults and cancellation', component: ResizeDefaultsAndCancellationDoc }
    ] as { id: string; label: string; component: unknown }[]
};
