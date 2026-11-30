import { signal } from '@angular/core';
import type { PdfFormField, PdfPageInfo } from '@openng/optimus-ui/types/pdfeditor';
import { closeView, loadPdf, openView, pageInfos, readForm, savePdf, type PdfEditable, type PdfView } from './pdf-backend';

/** What an opened document holds. */
export interface PdfOpened {
    pages: number;
    fields: number;
}

/**
 * The document the editor is working on: the bytes of the file, the copy of it that is edited, the copy that is drawn, and the
 * pages and the form read from it.
 *
 * Opening is asynchronous and can be overtaken by a later opening, or by the end of the editor: every step after an `await` asks
 * whether it is still the latest, and a stale opening lets go of what it made and reports `null`.
 */
export class PdfSession {
    /** The pages of the document. */
    readonly pages = signal<PdfPageInfo[]>([]);
    /** The fields of the form, with where each is. */
    readonly fields = signal<PdfFormField[]>([]);
    /** The document as the screen draws it. */
    readonly view = signal<PdfView | null>(null);

    /** The bytes of the document as they are now. */
    bytes: Uint8Array | null = null;

    private doc: PdfEditable | null = null;
    private token = 0;
    private destroyed = false;

    /** Takes bytes as the document: parses them for editing and for drawing. Resolves to `null` when a later opening overtook this one. */
    async open(bytes: Uint8Array): Promise<PdfOpened | null> {
        const token = ++this.token;
        const stale = () => token !== this.token || this.destroyed;
        const doc = await loadPdf(bytes);

        if (stale()) return null;

        const view = await openView(bytes);

        if (stale()) {
            closeView(view);

            return null;
        }

        const previous = this.view();
        const pages = pageInfos(doc);
        const fields = readForm(doc);

        this.bytes = bytes;
        this.doc = doc;
        this.fields.set(fields);
        this.pages.set(pages);
        this.view.set(view);

        if (previous) closeView(previous);

        return { pages: pages.length, fields: new Set(fields.map((f) => f.name)).size };
    }

    /** Changes the pages: the document is edited, saved to bytes and opened again. Throws when the change fails; the document is then as it was. */
    async edit(change: (doc: PdfEditable) => void | Promise<void>): Promise<PdfOpened | null> {
        if (!this.doc) return null;

        await change(this.doc);

        return this.open(await savePdf(this.doc));
    }

    /** Reopens the bytes the session holds, after an edit that broke the editable copy. */
    async recover(): Promise<void> {
        if (this.bytes) await this.open(this.bytes);
    }

    /** Closes the document. */
    clear(): void {
        this.token++;
        this.bytes = null;
        this.doc = null;
        this.pages.set([]);
        this.fields.set([]);

        const view = this.view();

        this.view.set(null);

        if (view) closeView(view);
    }

    /** Ends the session: whatever is opening is dropped when it lands. */
    destroy(): void {
        this.destroyed = true;
        this.token++;

        const view = this.view();

        if (view) closeView(view);
    }
}
