import { DrawingDestinationDoc } from '@/doc/diagram/drawing/destination-doc';
import { DrawingPreviewDoc } from '@/doc/diagram/drawing/preview-doc';
import { DrawingRegisteredDoc } from '@/doc/diagram/drawing/registered-doc';
import { DrawingShapesDoc } from '@/doc/diagram/drawing/shapes-doc';
import { DrawingUsageDoc } from '@/doc/diagram/drawing/usage-doc';

/**
 * Page "Drawing" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/drawing/`.
 */
export const DRAWING_PAGE = {
    id: 'drawing',
    label: 'Drawing',
    group: 'interaction',
    description: 'Draw primitive shapes with a transient preview, reject an invalid owner and select registered artwork.',
    children: [
        { id: 'drawing-usage', label: 'Usage', component: DrawingUsageDoc },
        { id: 'drawing-shapes', label: 'Draw a shape or supply explicit bounds', component: DrawingShapesDoc },
        { id: 'drawing-destination', label: 'Keep destination rejection visible', component: DrawingDestinationDoc },
        { id: 'drawing-registered', label: 'Choose registered artwork', component: DrawingRegisteredDoc },
        { id: 'drawing-preview', label: 'Preview, cancellation and history', component: DrawingPreviewDoc }
    ] as { id: string; label: string; component: unknown }[]
};
