/**
 * `prepareGanttPrint`: the same captured, paginated report as the SVG output, laid out in a hidden frame. The returned handle opens the
 * browser print dialog only when `print()` is called from a user action, and `close()` removes the frame (safe to call again).
 * Browser Save as PDF is separate from the programmatic PDF artifact.
 */
import type { GanttExportContext, GanttExportOptions, GanttPreparedPrint, GanttReadonly, GanttResult, GanttSnapshot } from '@openng/optimus-ui/types/gantt';
import { createBounds, diagnostic, failed, failure, lossReview, run, success } from './io-util';
import { buildReport } from './export';
import { fontFaceCss, renderSvgPage, usedFonts } from './export-svg';
import { MM_TO_PX } from './export-report';

interface FrameDocument {
    close(): void;
    fonts?: { ready: Promise<unknown> };
    open(): void;
    write(html: string): void;
}

interface FrameElement {
    contentDocument: FrameDocument | null;
    contentWindow: { focus(): void; print(): void } | null;
    onload: (() => void) | null;
    parentNode: { removeChild(node: unknown): unknown } | null;
    remove?: () => void;
    setAttribute(name: string, value: string): void;
    style: Record<string, string>;
}

interface PrintHost {
    document?: { body?: { appendChild(node: unknown): unknown }; createElement(name: 'iframe'): FrameElement };
}

const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Prepares the immutable paginated report without opening a dialog. The report waits for its fonts and images; call `print()` from a
 * user action and `close()` when the owner ends.
 */
export async function prepareGanttPrint(snapshot: GanttReadonly<GanttSnapshot>, options: Omit<GanttExportOptions, 'format'>, source?: GanttReadonly<GanttExportContext>): Promise<GanttResult<GanttPreparedPrint>> {
    return run(async () => {
        const host = globalThis as unknown as PrintHost;
        if (!host.document || typeof host.document.createElement !== 'function' || !host.document.body) return failed<GanttPreparedPrint>('print-unavailable', 'Printing needs a browser document.', { category: 'format' }, 'unsupported');
        const bounds = createBounds({ onProgress: options?.onProgress, signal: options?.signal });
        const report = await buildReport(snapshot, options, 'svg', source, bounds);
        const pending = lossReview(report.losses, report.options.accepted);
        if (pending.length) return failure('invalid', pending);
        bounds.check();

        const images = new Map<string, string>();
        const pageMarkup = report.pages.map((page) => `<section class="page" id="page-${page.index}">${renderSvgPage(page, report.env, images)}</section>`).join('');
        const pageWidth = report.options.page.width;
        const pageHeight = report.options.page.height;
        const mm = (px: number): string => `${Math.round((px / MM_TO_PX) * 100) / 100}mm`;
        const html =
            `<!doctype html><html lang="${escapeHtml(report.options.locale)}"><head><meta charset="utf-8"><title>${escapeHtml(report.meta.title)}</title>` +
            `<style>${fontFaceCss(usedFonts(report.pages, report.env))}@page{size:${mm(pageWidth)} ${mm(pageHeight)};margin:0}html,body{margin:0;padding:0;background:#fff}.page{width:${mm(pageWidth)};height:${mm(pageHeight)};overflow:hidden;break-after:page;page-break-after:always}.page:last-child{break-after:auto;page-break-after:auto}.page svg{display:block;width:100%;height:100%}</style></head>` +
            `<body>${pageMarkup}</body></html>`;

        const frame = host.document.createElement('iframe');
        frame.setAttribute('aria-hidden', 'true');
        frame.setAttribute('tabindex', '-1');
        frame.setAttribute('title', report.meta.title);
        Object.assign(frame.style, { border: '0', height: '0', left: '-10000px', position: 'fixed', top: '0', width: '0' });
        let closed = false;
        const close = (): void => {
            if (closed) return;
            closed = true;
            if (typeof frame.remove === 'function') frame.remove();
            else frame.parentNode?.removeChild(frame);
        };
        try {
            host.document.body.appendChild(frame);
            const frameDocument = frame.contentDocument;
            if (!frameDocument) {
                close();
                return failed<GanttPreparedPrint>('print-unavailable', 'The print frame has no document.', { category: 'format' }, 'unsupported');
            }
            frameDocument.open();
            frameDocument.write(html);
            frameDocument.close();
            // The frame is ready when its fonts have loaded; images are inline data and decode with the document.
            if (frameDocument.fonts?.ready) await frameDocument.fonts.ready;
            bounds.check();
        } catch (error) {
            close();
            throw error;
        }
        const prepared: GanttPreparedPrint = Object.freeze({
            close,
            print(): GanttResult<void> {
                if (closed) return failure('disposed', [diagnostic('print-closed', 'The prepared report is closed; prepare it again to print.', { category: 'format' })]);
                try {
                    const win = frame.contentWindow;
                    if (!win) return failure('failed', [diagnostic('print-unavailable', 'The print frame has no window.', { category: 'format' })]);
                    win.focus();
                    win.print();
                    return success(undefined);
                } catch (error) {
                    return failure('failed', [diagnostic('print-failed', error instanceof Error ? error.message : 'The browser refused to print.', { category: 'format' })]);
                }
            }
        });
        return success(prepared, report.diagnostics);
    });
}
