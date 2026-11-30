import { InjectionToken, type Signal, type WritableSignal } from '@angular/core';
import type { PdfAnnotation, PdfAnnotationInput, PdfChangeEvent, PdfEditorMessages, PdfFontFamily, PdfFormField, PdfFormValues, PdfPageInfo, PdfTool } from '@openng/optimus-ui/types/pdfeditor';
import type { PdfView } from './pdf-backend';
import type { PdfTextMetrics } from './pdf-text';

/**
 * What the parts of the editor -- toolbar, thumbnails, page, annotations, form -- need from the editor that holds them.
 *
 * The parts are components of their own, and they reach the editor through this contract instead of importing its class, which
 * would make the files import each other in a circle.
 */
export interface PdfEditorContext {
    // Look
    cx(key: string, params?: object): string | undefined;
    ptm(key: string, params?: object): Record<string, unknown> | undefined;
    readonly text: Signal<PdfEditorMessages>;
    fill(message: string, values: Record<string, string | number>): string;

    // The document
    readonly pages: Signal<PdfPageInfo[]>;
    readonly fields: Signal<PdfFormField[]>;
    readonly view: Signal<PdfView | null>;
    readonly current: Signal<PdfPageInfo | null>;
    readonly loading: Signal<boolean>;
    readonly failure: Signal<string>;
    readonly readonly: Signal<boolean>;
    readonly sidebar: Signal<boolean>;

    // The view
    readonly pageIndex: Signal<number>;
    readonly scale: Signal<number>;
    readonly sidebarOpen: WritableSignal<boolean>;
    goTo(index: number): void;
    zoomIn(): void;
    zoomOut(): void;
    zoomTo(scale: number): void;
    fitWidth(): void;

    // What is drawn next
    readonly tool: Signal<PdfTool>;
    readonly color: Signal<string>;
    readonly strokeWidth: WritableSignal<number>;
    readonly fontSize: Signal<number>;
    readonly fontFamily: Signal<PdfFontFamily>;
    readonly highlightColor: Signal<string>;
    readonly highlightOpacity: Signal<number>;
    readonly fillColor: Signal<string>;
    readonly signature: Signal<string | null>;
    setTool(tool: PdfTool): void;
    /** Sets the tool without the side effects of choosing it, such as opening the file picker of the image tool. */
    switchTool(tool: PdfTool): void;
    setColor(color: string): void;
    setFontSize(size: number): void;
    setFontFamily(family: PdfFontFamily): void;

    // The annotations
    readonly annotations: WritableSignal<PdfAnnotation[]>;
    readonly selectedId: WritableSignal<string | null>;
    readonly editingId: WritableSignal<string | null>;
    readonly metrics: PdfTextMetrics;
    addAnnotation<T extends PdfAnnotation = PdfAnnotation>(annotation: PdfAnnotationInput<T>): T;
    removeSelected(): void;
    /** Records the state before a change that is about to be made, so that it can be undone. */
    remember(): void;
    emitChange(type: PdfChangeEvent['type']): void;
    /** Opens the picker of a picture; the picture goes where the point is. */
    pickPicture(point: [number, number]): void;
    placePictureSafely(dataUrl: string, x: number, y: number, type: 'image' | 'signature'): void;
    requestSignature(): void;
    commitText(text: string): void;
    reportFailure(message: string): void;

    // History and pages
    readonly canUndo: Signal<boolean>;
    readonly canRedo: Signal<boolean>;
    undo(): Promise<void>;
    redo(): Promise<void>;
    rotateCurrentPage(by?: number, index?: number): Promise<void>;
    addBlankPage(at?: number): Promise<void>;
    deleteCurrentPage(index?: number): Promise<void>;
    movePage(from: number, to: number): Promise<void>;
    pickDocument(): void;
    download(fileName?: string): Promise<void>;

    // The form
    readonly formValues: Signal<PdfFormValues>;
    setFormValue(name: string, value: PdfFormValues[string]): void;
}

/** Where the parts of the editor find the editor that holds them. */
export const PDF_EDITOR = new InjectionToken<PdfEditorContext>('PDF_EDITOR');
