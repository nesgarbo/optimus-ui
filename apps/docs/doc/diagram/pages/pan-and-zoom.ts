import { PanAndZoomUsageDoc } from '@/doc/diagram/pan-and-zoom/usage-doc';
import { PanAndZoomMoveTheCanvasAndFitASelectionDoc } from '@/doc/diagram/pan-and-zoom/move-the-canvas-and-fit-a-selection-doc';
import { PanAndZoomLimitTheViewAndUseAnOverviewDoc } from '@/doc/diagram/pan-and-zoom/limit-the-view-and-use-an-overview-doc';
import { PanAndZoomNativeInputAndKeyboardAlternativesDoc } from '@/doc/diagram/pan-and-zoom/native-input-and-keyboard-alternatives-doc';
import { PanAndZoomStartWithAReadableDetailDoc } from '@/doc/diagram/pan-and-zoom/start-with-a-readable-detail-doc';

/**
 * Page "Pan and Zoom" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/pan-and-zoom/`.
 */
export const PAN_AND_ZOOM_PAGE = {
    id: 'pan-and-zoom',
    label: 'Pan and Zoom',
    group: 'interaction',
    description: 'Navigate a canvas, fit a selection and constrain the view without changing the saved diagram.',
    children: [
        { id: 'pan-and-zoom-usage', label: 'Usage', component: PanAndZoomUsageDoc },
        { id: 'pan-and-zoom-move-the-canvas-and-fit-a-selection', label: 'Move the canvas and fit a selection', component: PanAndZoomMoveTheCanvasAndFitASelectionDoc },
        { id: 'pan-and-zoom-limit-the-view-and-use-an-overview', label: 'Limit the view and use an overview', component: PanAndZoomLimitTheViewAndUseAnOverviewDoc },
        { id: 'pan-and-zoom-native-input-and-keyboard-alternatives', label: 'Native input and keyboard alternatives', component: PanAndZoomNativeInputAndKeyboardAlternativesDoc },
        { id: 'pan-and-zoom-start-with-a-readable-detail', label: 'Start with a readable detail', component: PanAndZoomStartWithAReadableDetailDoc }
    ] as { id: string; label: string; component: unknown }[]
};
