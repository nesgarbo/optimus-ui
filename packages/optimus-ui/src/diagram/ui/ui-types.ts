/**
 * Shared types of the editor parts: drawing choices, the output panel and the export transports.
 */
import type { DiagramConnectionPathType, DiagramExportResult, DiagramPrintPlan, DiagramRasterSummary, DiagramSvgDocument } from '@openng/optimus-ui/types/diagram';

export type { DiagramDrawingOption, DiagramDrawingSpec } from '@openng/optimus-ui/types/diagram';

export interface DiagramPathChoice {
    label: string;
    value: DiagramConnectionPathType;
}

/** The outcome of a command a part ran, as the toolbar reports it. */
export interface DiagramPendingCommand {
    id: string;
    label: string;
}

// Output

export type DiagramOutputFormat = 'svg' | 'png' | 'jpeg' | 'print';

export type DiagramOutputScope = 'page' | 'selection' | 'all';

export type SvgResult = DiagramExportResult<DiagramSvgDocument[]>;

export type RasterResult = DiagramExportResult<DiagramRasterSummary>;

export type PrintResult = DiagramExportResult<DiagramPrintPlan>;

export type DiagramPrintState = 'idle' | 'error' | 'preparing' | 'ready' | 'requested' | 'rendering' | 'closed';

export interface DiagramDownloaded {
    filename: string;
    pageId: string;
    bytes: number;
}
