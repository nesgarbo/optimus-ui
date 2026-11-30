/**
 * The one door between the PDF editor and whatever reads, draws and writes PDF files.
 *
 * The editor never imports an engine: it imports this file. Today what is behind it is the engine of Optimus UI (`pdfengine`).
 *
 * @module pdf-backend
 */
import { openDocument, renderPage as renderEnginePage, type PageRender, type PdfDocument } from '@openng/optimus-ui/pdfengine';

export {
    applyFormValues,
    createTextMeasurer,
    deletePage,
    drawAnnotations,
    exportPdf,
    extractPages,
    flattenForm,
    insertBlankPage,
    LINE_HEIGHT,
    loadPdf,
    looksLikePdf,
    MAX_CANVAS_PIXELS,
    MAX_CANVAS_SIDE,
    mergePdf,
    movePage,
    needsUnicode,
    pageInfos,
    readForm,
    rotatePage,
    safeText,
    TEXT_PADDING,
    wrapText,
    type PageRender,
    type TextMeasurer
} from '@openng/optimus-ui/pdfengine';

/** A document opened for editing: pages can be changed and the file saved. */
export type PdfEditable = PdfDocument;
/** A document opened for drawing: pages can be painted on a canvas. */
export type PdfView = PdfDocument;

/** The number of pages of a document opened for editing. */
export function pageCount(doc: PdfEditable): number {
    return doc.getPageCount();
}

/** The bytes of a document opened for editing, with the changes made to it. */
export function savePdf(doc: PdfEditable): Promise<Uint8Array> {
    return doc.save();
}

/** Opens a document for drawing. */
export function openView(bytes: Uint8Array): Promise<PdfView> {
    return openDocument(bytes);
}

/** Lets go of what a view holds. The engine keeps nothing outside the document, so there is nothing to release. */
export function closeView(_view: PdfView): void {}

/** The number of pages of a view. */
export function viewPageCount(view: PdfView): number {
    return view.pageCount;
}

/**
 * Draws a page on a canvas. `scale` is CSS pixels per point; the canvas gets as many device pixels as the screen has, within the
 * limits of {@link MAX_CANVAS_PIXELS} and {@link MAX_CANVAS_SIDE}. A page turned in the file comes out turned.
 */
export function renderPage(view: PdfView, index: number, canvas: HTMLCanvasElement, scale: number, pixelRatio = 1): PageRender {
    return renderEnginePage(view, index, canvas, scale, pixelRatio);
}
