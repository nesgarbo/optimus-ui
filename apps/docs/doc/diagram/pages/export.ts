import { ExportAsyncTemplateDataDoc } from '@/doc/diagram/export/async-template-data-doc';
import { ExportConnectorPaintOrderDoc } from '@/doc/diagram/export/connector-paint-order-doc';
import { ExportHeadlessDoc } from '@/doc/diagram/export/headless-doc';
import { ExportHtmlAdapterDoc } from '@/doc/diagram/export/html-adapter-doc';
import { ExportOpaqueJpegDoc } from '@/doc/diagram/export/opaque-jpeg-doc';
import { ExportOutputPanelDoc } from '@/doc/diagram/export/output-panel-doc';
import { ExportRenderedTemplatesDoc } from '@/doc/diagram/export/rendered-templates-doc';
import { ExportSvgScopeDoc } from '@/doc/diagram/export/svg-scope-doc';
import { ExportTileStreamDoc } from '@/doc/diagram/export/tile-stream-doc';
import { ExportTransparentPngDoc } from '@/doc/diagram/export/transparent-png-doc';

/**
 * Page "Export" of the Diagram docs (integration). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/export/`.
 */
export const EXPORT_PAGE = {
    id: 'export',
    label: 'Export',
    group: 'integration',
    description: 'Export rendered Diagram templates to SVG, PNG, JPEG, and browser print, or create detached portable output.',
    children: [
        { id: 'export-rendered-templates', label: 'Export rendered templates', component: ExportRenderedTemplatesDoc },
        { id: 'export-async-template-data', label: 'Wait for async template data', component: ExportAsyncTemplateDataDoc },
        { id: 'export-headless', label: 'Save files with a headless browser', component: ExportHeadlessDoc },
        { id: 'export-output-panel', label: 'Arrange the copied output controls', component: ExportOutputPanelDoc },
        { id: 'export-svg-scope', label: 'SVG scope and per-page downloads', component: ExportSvgScopeDoc },
        { id: 'export-transparent-png', label: 'Transparent PNG', component: ExportTransparentPngDoc },
        { id: 'export-opaque-jpeg', label: 'JPEG with an opaque background', component: ExportOpaqueJpegDoc },
        { id: 'export-html-adapter', label: 'Represent custom HTML content explicitly', component: ExportHtmlAdapterDoc },
        { id: 'export-tile-stream', label: 'Bounded tile streaming', component: ExportTileStreamDoc },
        { id: 'export-connector-paint-order', label: 'Connector paint order', component: ExportConnectorPaintOrderDoc }
    ] as { id: string; label: string; component: unknown }[]
};
