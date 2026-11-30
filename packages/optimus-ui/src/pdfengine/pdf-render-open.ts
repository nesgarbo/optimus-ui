import { PdfDocument } from './pdf-document';

/**
 * Opens a PDF for drawing: `PdfDocument.load` on a copy of the bytes, so the caller keeps its buffer.
 *
 * @group Method
 */
export function openDocument(bytes: Uint8Array | ArrayBuffer): Promise<PdfDocument> {
    return PdfDocument.load(bytes instanceof Uint8Array ? bytes.slice() : bytes.slice(0));
}
