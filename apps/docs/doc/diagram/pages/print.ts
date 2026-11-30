import { PrintActualDoc } from '@/doc/diagram/print/actual-doc';
import { PrintBrowserErrorsDoc } from '@/doc/diagram/print/browser-errors-doc';
import { PrintConnectorPaintOrderDoc } from '@/doc/diagram/print/connector-paint-order-doc';
import { PrintDetachedPreparationDoc } from '@/doc/diagram/print/detached-preparation-doc';
import { PrintFitDoc } from '@/doc/diagram/print/fit-doc';
import { PrintPaintAndCropsDoc } from '@/doc/diagram/print/paint-and-crops-doc';
import { PrintPaperLimitsDoc } from '@/doc/diagram/print/paper-limits-doc';
import { PrintUsageDoc } from '@/doc/diagram/print/usage-doc';

/**
 * Page "Print" of the Diagram docs (integration). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/print/`.
 */
export const PRINT_PAGE = {
    id: 'print',
    label: 'Print',
    group: 'integration',
    description: 'Prepare isolated print sheets, choose fit or actual-scale pagination, and request browser print from a user action.',
    children: [
        { id: 'print-usage', label: 'Usage', component: PrintUsageDoc },
        { id: 'print-fit', label: 'Fit one source page to a sheet', component: PrintFitDoc },
        { id: 'print-actual', label: 'Actual scale and tiled physical sheets', component: PrintActualDoc },
        { id: 'print-paper-limits', label: 'Paper, orientation and limits', component: PrintPaperLimitsDoc },
        { id: 'print-paint-and-crops', label: 'Preserve content paint and explicit crops', component: PrintPaintAndCropsDoc },
        { id: 'print-detached-preparation', label: 'Own detached preparation and cleanup', component: PrintDetachedPreparationDoc },
        { id: 'print-browser-errors', label: 'Browser settings and errors', component: PrintBrowserErrorsDoc },
        { id: 'print-connector-paint-order', label: 'Connector paint order', component: PrintConnectorPaintOrderDoc }
    ] as { id: string; label: string; component: unknown }[]
};
