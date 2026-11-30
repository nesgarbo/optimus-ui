import { isPlatformBrowser } from '@angular/common';
import {
    afterNextRender,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    input,
    model,
    NgModule,
    numberAttribute,
    output,
    PLATFORM_ID,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { SharedModule } from '@openng/optimus-ui/api';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import type { PdfAnnotation, PdfAnnotationInput, PdfChangeEvent, PdfEditorMessages, PdfEditorPassThrough, PdfFailedEvent, PdfFontFamily, PdfFormValues, PdfImageAnnotation, PdfLoadedEvent, PdfTool } from '@openng/optimus-ui/types/pdfeditor';
import { exportPdf, extractPages, loadPdf, looksLikePdf, mergePdf, movePage as movePageIn, pageCount, deletePage as deletePageIn, insertBlankPage, rotatePage as rotatePageIn } from './pdf-backend';
import { PDF_EDITOR, type PdfEditorContext } from './pdf-context';
import { PdfHistory, type PdfSnapshot } from './pdf-history';
import { afterDeletePage, afterInsertPage, afterMovePage, moveAnnotation, nextAnnotationId } from './pdf-model';
import { PdfSession } from './pdf-session';
import { PdfStage } from './pdf-stage';
import { PdfTextMetrics } from './pdf-text';
import { PdfThumbnails } from './pdf-thumbnails';
import { PdfToolbar } from './pdf-toolbar';
import { PdfEditorStyle } from './style/pdfeditorstyle';

/** Where the PDF can come from. */
export type PdfSource = string | URL | Blob | ArrayBuffer | Uint8Array | null | undefined;

const MESSAGES: PdfEditorMessages = {
    toolbar: 'PDF tools',
    thumbnails: 'Thumbnails',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    zoomOut: 'Zoom out',
    zoomIn: 'Zoom in',
    fitWidth: 'Fit width',
    zoomLevel: 'Zoom',
    tool: 'Tool',
    toolSelect: 'Select',
    toolText: 'Text',
    toolHighlight: 'Highlight',
    toolRectangle: 'Rectangle',
    toolEllipse: 'Ellipse',
    toolLine: 'Line',
    toolArrow: 'Arrow',
    toolDraw: 'Draw',
    toolImage: 'Image',
    toolSignature: 'Signature',
    colour: 'Colour',
    lineWidth: 'Line width',
    fontSize: 'Font size',
    font: 'Font',
    undo: 'Undo',
    redo: 'Redo',
    deleteSelected: 'Delete selected',
    rotatePage: 'Rotate page',
    addBlankPage: 'Add a blank page',
    mergePdf: 'Merge another PDF',
    deletePage: 'Delete page',
    save: 'Save',
    pages: 'Pages',
    page: 'Page {page}',
    pageOf: 'Page {page} of {count}',
    annotations: 'Annotations',
    loading: 'Loading…',
    noDocument: 'No document',
    openFailed: 'The document could not be opened',
    loadFailed: 'The document could not be loaded ({status})',
    notPdf: 'This is not a PDF',
    pictureTooBig: 'The picture is too big',
    pictureUnreadable: 'The picture could not be read',
    picturePlaceFailed: 'The picture could not be placed',
    changeFailed: 'The change could not be made',
    noDocumentError: 'There is no document'
};

/** The biggest picture a user can put on a page, as a data URL (characters) and in pixels. */
const MAX_PICTURE_CHARS = 28 * 1024 * 1024;
const MAX_PICTURE_PIXELS = 40_000_000;
const MIN_SCALE = 0.25;
const MAX_SCALE = 5;

/**
 * PdfEditor edits PDF documents: it draws annotations on pages, fills in forms, and turns, deletes, moves, adds and merges pages.
 *
 * Pages are read, drawn and written by the PDF engine of Optimus UI, which is part of the library: there is nothing to install. The
 * annotations are the `annotations` model, in PDF points from the top left of the page as it is shown, so they can be read, saved
 * and restored by the app. `save` makes a new file with the annotations written into the pages and the form filled in; the original
 * is not touched.
 *
 * Annotations cover text, highlights, rectangles, ellipses, lines, arrows, freehand drawing and pictures, and a signature is a
 * picture: drawing one with `p-signature` and passing its value as `signature` places it with the signature tool.
 *
 * @group Components
 */
@Component({
    selector: 'p-pdfeditor',
    standalone: true,
    imports: [SharedModule, PdfToolbar, PdfThumbnails, PdfStage],
    template: `
        @if (toolbar()) {
            <p-pdfeditor-toolbar />
        }
        <div [class]="cx('body')">
            @if (sidebar() && sidebarOpen()) {
                <p-pdfeditor-thumbnails />
            }
            <p-pdfeditor-stage />
        </div>
        <input #imageInput type="file" accept="image/png,image/jpeg" hidden aria-hidden="true" tabindex="-1" (change)="onImagePicked($event)" />
        <input #mergeInput type="file" accept="application/pdf" hidden aria-hidden="true" tabindex="-1" (change)="onMergePicked($event)" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [PdfEditorStyle, { provide: PARENT_INSTANCE, useExisting: PdfEditor }, { provide: PDF_EDITOR, useExisting: PdfEditor }],
    host: {
        '[class]': 'cx("root")',
        'data-scope': 'pdfeditor',
        'data-part': 'root',
        '[attr.data-tool]': 'readonly() ? null : tool()',
        '[attr.data-readonly]': 'readonly() ? "" : null',
        '[attr.data-loading]': 'loading() ? "" : null',
        tabindex: '0',
        '(keydown)': 'onKeydown($event)'
    },
    hostDirectives: [Bind]
})
export class PdfEditor extends BaseComponent<PdfEditorPassThrough> implements PdfEditorContext {
    componentName = 'PdfEditor';

    /** @internal */
    _componentStyle = inject(PdfEditorStyle);

    private readonly bindDirectiveInstance = inject(Bind, { self: true });
    private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
    private readonly destroyRef = inject(DestroyRef);
    private readonly stage = viewChild(PdfStage);
    private readonly imageInput = viewChild.required<ElementRef<HTMLInputElement>>('imageInput');
    private readonly mergeInput = viewChild.required<ElementRef<HTMLInputElement>>('mergeInput');

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }

    // ---------------------------------------------------------------------------------------------
    // Props
    // ---------------------------------------------------------------------------------------------

    /**
     * The document: a URL, a `Blob` or `File`, or the bytes of the file.
     * @group Props
     */
    readonly src = input<PdfSource>(null);
    /**
     * Replaces the texts the editor shows and announces. Entries left out keep the English default. `{page}`, `{count}` and `{status}` are replaced where an entry lists them.
     * @group Props
     */
    readonly messages = input<Partial<PdfEditorMessages>>({});
    /** The text, with the replacements the `messages` input makes. @internal */
    readonly text = computed<PdfEditorMessages>(() => ({ ...MESSAGES, ...this.messages() }));
    /**
     * What is drawn on the pages. Supports `[(annotations)]`.
     * @group Props
     */
    readonly annotations = model<PdfAnnotation[]>([]);
    /**
     * The values of the form fields, by field name. Supports `[(formValues)]`. A field with no entry has the value the file gives it.
     * @group Props
     */
    readonly formValues = model<PdfFormValues>({});
    /**
     * The page that is shown, from 0. Supports `[(pageIndex)]`.
     * @group Props
     */
    readonly pageIndex = model(0);
    /**
     * Zoom: CSS pixels per point of the page. Supports `[(scale)]`.
     * @group Props
     */
    readonly scale = model(1);
    /**
     * What the pointer does on the page. Supports `[(tool)]`.
     * @group Props
     */
    readonly tool = model<PdfTool>('select');
    /**
     * Colour of what is drawn next, and of the selected annotation when it changes.
     * @group Props
     */
    readonly color = model('#e11d48');
    /**
     * Line width of what is drawn next, in points.
     * @group Props
     */
    readonly strokeWidth = model(2);
    /**
     * Size of the text written next, in points.
     * @group Props
     */
    readonly fontSize = model(14);
    /**
     * Font of the text written next.
     * @group Props
     */
    readonly fontFamily = model<PdfFontFamily>('helvetica');
    /**
     * Colour of a highlight.
     * @group Props
     */
    readonly highlightColor = input('#facc15');
    /**
     * Opacity of a highlight, from 0 to 1.
     * @group Props
     */
    readonly highlightOpacity = input(0.4, { transform: numberAttribute });
    /**
     * Fill of the rectangles and ellipses that are drawn next. Empty leaves them hollow.
     * @group Props
     */
    readonly fillColor = input('');
    /**
     * A signature as a PNG data URL, placed by the signature tool. Draw one with `p-signature`.
     * @group Props
     */
    readonly signature = input<string | null>(null);
    /**
     * Shows the toolbar.
     * @group Props
     */
    readonly toolbar = input(true, { transform: booleanAttribute });
    /**
     * Allows the sidebar of thumbnails.
     * @group Props
     */
    readonly sidebar = input(true, { transform: booleanAttribute });
    /**
     * Shows the sidebar of thumbnails. Supports `[(sidebarOpen)]`.
     * @group Props
     */
    readonly sidebarOpen = model(true);
    /**
     * Shows the document and its form, and lets nothing be changed.
     * @group Props
     */
    readonly readonly = input(false, { transform: booleanAttribute });
    /**
     * Makes the form part of the pages when the file is saved, so it can no longer be filled in.
     * @group Props
     */
    readonly flatten = input(false, { transform: booleanAttribute });
    /**
     * Name of the file that `download` writes.
     * @group Props
     */
    readonly fileName = input('document.pdf');
    /**
     * Fits the page to the width of the editor when a document opens.
     * @group Props
     */
    readonly fitOnLoad = input(false, { transform: booleanAttribute });
    /**
     * A TrueType or OpenType font (`.ttf`, `.otf`) for the text that the standard fonts cannot show: Cyrillic, Greek, Asian scripts and the like. A URL, a `Blob` or the bytes of the file. Without it, such a character is saved as `?`.
     * @group Props
     */
    readonly unicodeFont = input<PdfSource>(null);
    /**
     * Has no effect: the editor no longer uses pdf.js, so there is no worker to point at. It stays so that templates written for version 3.0 keep compiling.
     * @deprecated since 3.1, the engine runs in the page and needs no worker.
     * @group Props
     */
    readonly workerSrc = input('');
    /**
     * Has no effect: the editor no longer uses pdf.js, so there are no `cmaps`, `standard_fonts` or `wasm` files to load. It stays so that templates written for version 3.0 keep compiling.
     * @deprecated since 3.1, the engine carries what it needs.
     * @group Props
     */
    readonly assetsUrl = input('');

    // ---------------------------------------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------------------------------------

    /**
     * Emitted when a document is open.
     * @group Emits
     */
    readonly loaded = output<PdfLoadedEvent>();
    /**
     * Emitted when a document could not be opened.
     * @group Emits
     */
    readonly failed = output<PdfFailedEvent>();
    /**
     * Emitted when the annotations, the form or the pages change.
     * @group Emits
     */
    readonly changed = output<PdfChangeEvent>();
    /**
     * Emitted when the signature tool is used and there is no `signature`.
     * @group Emits
     */
    readonly signatureRequested = output<void>();
    /**
     * Emitted with the new file when `download` or `save` makes it.
     * @group Emits
     */
    readonly saved = output<Uint8Array>();

    // ---------------------------------------------------------------------------------------------
    // State
    // ---------------------------------------------------------------------------------------------

    private readonly session = new PdfSession();
    private readonly history = new PdfHistory();

    /** The pages of the document. */
    readonly pages = this.session.pages;
    /** The fields of the form, with where each is. */
    readonly fields = this.session.fields;
    /** The document as the screen draws it. @internal */
    readonly view = this.session.view;
    /** `true` while a document is being opened. */
    readonly loading = signal(false);
    /** Why the last document could not be opened. */
    readonly failure = signal('');
    /** The annotation that is selected. */
    readonly selectedId = signal<string | null>(null);
    /** `true` when there is something to undo. */
    readonly canUndo = this.history.canUndo;
    /** `true` when there is something to redo. */
    readonly canRedo = this.history.canRedo;
    /** The page that is shown. */
    readonly current = computed(() => this.pages()[this.pageIndex()] ?? null);
    /** The annotation whose text is being typed. @internal */
    readonly editingId = signal<string | null>(null);
    /** Measures text the way the saved file will. @internal */
    readonly metrics = new PdfTextMetrics();

    private sourceToken = 0;
    private destroyed = false;
    private pendingPicture: [number, number] = [40, 40];

    constructor() {
        super();

        afterNextRender(() => {
            // The measurer follows the font of its own, once it has been read.
            effect(
                () => {
                    const source = this.unicodeFont();

                    untracked(() => void this.loadUnicodeFont(source));
                },
                { injector: this.injector }
            );

            // A new source opens a new document.
            effect(
                () => {
                    const src = this.src();

                    untracked(() => void this.openSource(src));
                },
                { injector: this.injector }
            );
        });

        this.destroyRef.onDestroy(() => {
            this.destroyed = true;
            this.sourceToken++;
            this.metrics.dispose();
            this.session.destroy();
        });
    }

    // ---------------------------------------------------------------------------------------------
    // Opening
    // ---------------------------------------------------------------------------------------------

    private async openSource(src: PdfSource): Promise<void> {
        const token = ++this.sourceToken;

        if (this.destroyed) return;

        if (src == null || src === '') {
            this.session.clear();
            this.loading.set(false);

            return;
        }

        this.loading.set(true);
        this.failure.set('');

        try {
            const bytes = await this.readSource(src);

            if (token !== this.sourceToken) return;

            this.history.clear();
            this.selectedId.set(null);
            this.pageIndex.set(0);
            await this.open(bytes);

            if (token !== this.sourceToken || this.destroyed) return;

            if (this.fitOnLoad()) this.fitWidth();

            this.changed.emit({ type: 'load' });
        } catch (error) {
            if (token !== this.sourceToken) return;

            const message = error instanceof Error ? error.message : this.text().openFailed;

            if (this.destroyed) return;

            this.failure.set(message);
            this.session.clear();
            this.failed.emit({ message });
        } finally {
            if (token === this.sourceToken) this.loading.set(false);
        }
    }

    private async readSource(src: Exclude<PdfSource, null | undefined>): Promise<Uint8Array> {
        let bytes: Uint8Array;

        if (typeof src === 'string' || src instanceof URL) {
            const response = await fetch(src);

            if (!response.ok) throw new Error(this.fill(this.text().loadFailed, { status: response.status }));

            bytes = new Uint8Array(await response.arrayBuffer());
        } else if (src instanceof Blob) bytes = new Uint8Array(await src.arrayBuffer());
        else if (src instanceof Uint8Array) bytes = src.slice();
        else bytes = new Uint8Array(src.slice(0));

        if (!looksLikePdf(bytes)) throw new Error(this.text().notPdf);

        return bytes;
    }

    /** Takes bytes as the document. A later opening, or the end of the editor, makes this one stale at every `await`. */
    private async open(bytes: Uint8Array): Promise<void> {
        const opened = await this.session.open(bytes);

        if (!opened || this.destroyed) return;

        if (this.pageIndex() >= opened.pages) this.pageIndex.set(Math.max(opened.pages - 1, 0));

        this.loaded.emit(opened);
    }

    private async loadUnicodeFont(source: PdfSource): Promise<void> {
        let bytes: Uint8Array | null = null;

        try {
            if (source == null || source === '') bytes = null;
            else if (typeof source === 'string' || source instanceof URL) bytes = new Uint8Array(await (await fetch(source)).arrayBuffer());
            else if (source instanceof Blob) bytes = new Uint8Array(await source.arrayBuffer());
            else bytes = source instanceof Uint8Array ? source.slice() : new Uint8Array(source.slice(0));
        } catch {
            bytes = null;
        }

        await this.metrics.load(bytes);
    }

    /** Puts values in the `{name}` holes of a message. @internal */
    fill(message: string, values: Record<string, string | number>): string {
        return message.replace(/\{(\w+)\}/g, (hole, name) => (name in values ? String(values[name]) : hole));
    }

    // ---------------------------------------------------------------------------------------------
    // History
    // ---------------------------------------------------------------------------------------------

    private snapshot(): PdfSnapshot | null {
        return this.session.bytes ? { annotations: this.annotations(), bytes: this.session.bytes, page: this.pageIndex() } : null;
    }

    /** Records the state before a change, so that it can be undone. @internal */
    remember(): void {
        const snapshot = this.snapshot();

        if (snapshot) this.history.remember(snapshot);
    }

    /** @internal */
    emitChange(type: PdfChangeEvent['type']): void {
        this.changed.emit({ type });
    }

    /** @internal */
    reportFailure(message: string): void {
        this.failed.emit({ message });
    }

    private async restore(snapshot: PdfSnapshot, type: 'undo' | 'redo'): Promise<void> {
        this.selectedId.set(null);
        this.editingId.set(null);

        if (snapshot.bytes !== this.session.bytes) await this.open(snapshot.bytes);

        this.annotations.set(snapshot.annotations);
        this.pageIndex.set(Math.min(snapshot.page, this.pages().length - 1));
        this.changed.emit({ type });
    }

    /** Goes back one change: an annotation, or a page operation. */
    async undo(): Promise<void> {
        const now = this.snapshot();
        const snapshot = now && this.history.undo(now);

        if (snapshot) await this.restore(snapshot, 'undo');
    }

    /** Goes forward again after an undo. */
    async redo(): Promise<void> {
        const now = this.snapshot();
        const snapshot = now && this.history.redo(now);

        if (snapshot) await this.restore(snapshot, 'redo');
    }

    // ---------------------------------------------------------------------------------------------
    // Annotations
    // ---------------------------------------------------------------------------------------------

    /** Adds an annotation. Without an `id` one is made up. Returns the annotation as it was added. */
    addAnnotation<T extends PdfAnnotation = PdfAnnotation>(annotation: PdfAnnotationInput<T>): T {
        const added = { ...annotation, id: annotation.id ?? nextAnnotationId() } as unknown as T;

        this.remember();
        this.annotations.set([...this.annotations(), added]);
        this.changed.emit({ type: 'annotation' });

        return added;
    }

    /** Changes the annotation with an id. */
    updateAnnotation(id: string, change: Partial<PdfAnnotation>): void {
        this.remember();
        this.annotations.set(this.annotations().map((a) => (a.id === id ? ({ ...a, ...change } as PdfAnnotation) : a)));
        this.changed.emit({ type: 'annotation' });
    }

    /** Removes the annotation with an id. */
    removeAnnotation(id: string): void {
        this.remember();
        this.annotations.set(this.annotations().filter((a) => a.id !== id));

        if (this.selectedId() === id) this.selectedId.set(null);

        this.changed.emit({ type: 'annotation' });
    }

    /** Removes the selected annotation. */
    removeSelected(): void {
        const id = this.selectedId();

        if (id) this.removeAnnotation(id);
    }

    /** Removes every annotation, or those of one page. */
    clearAnnotations(page?: number): void {
        this.remember();
        this.annotations.set(page == null ? [] : this.annotations().filter((a) => a.page !== page));
        this.selectedId.set(null);
        this.changed.emit({ type: 'annotation' });
    }

    /** Selects an annotation, on the page it is on. */
    select(id: string | null): void {
        const a = id ? this.annotations().find((x) => x.id === id) : null;

        this.selectedId.set(a ? a.id : null);

        if (a) this.goTo(a.page);
    }

    /** Copies the selected annotation, a little to the side. */
    duplicateSelected(): void {
        const a = this.annotations().find((x) => x.id === this.selectedId());

        if (!a) return;

        const copy = this.addAnnotation(moveAnnotation({ ...a, id: nextAnnotationId() }, 10, 10));

        this.selectedId.set(copy.id);
    }

    private selected(): PdfAnnotation | undefined {
        return this.annotations().find((x) => x.id === this.selectedId());
    }

    /** Sets the tool, and drops what was being done with the last one. */
    setTool(tool: PdfTool): void {
        this.tool.set(tool);

        if (tool === 'image') this.pickPicture([40, 40]);
    }

    /** Sets the tool with none of the effects of choosing it. @internal */
    switchTool(tool: PdfTool): void {
        this.tool.set(tool);
    }

    /** Sets the colour, and the selected annotation takes it. */
    setColor(color: string): void {
        this.color.set(color);

        const a = this.selected();

        if (a && 'color' in a) this.updateAnnotation(a.id, { color } as Partial<PdfAnnotation>);
    }

    /** Sets the font size, and the selected text takes it. */
    setFontSize(size: number): void {
        this.fontSize.set(size);

        const a = this.selected();

        if (a?.type === 'text') this.updateAnnotation(a.id, { fontSize: size, height: this.metrics.height(a.text, a.width, size, a.fontFamily) } as Partial<PdfAnnotation>);
    }

    /** Sets the font, and the selected text takes it. */
    setFontFamily(family: PdfFontFamily): void {
        this.fontFamily.set(family);

        const a = this.selected();

        if (a?.type === 'text') this.updateAnnotation(a.id, { fontFamily: family, height: this.metrics.height(a.text, a.width, a.fontSize, family) } as Partial<PdfAnnotation>);
    }

    /** Ends the editing of a text, with what was typed. A text with nothing in it is removed. @internal */
    commitText(text: string): void {
        const id = this.editingId();

        if (!id) return;

        this.editingId.set(null);

        const a = this.annotations().find((x) => x.id === id);

        if (a?.type !== 'text') return;

        if (!text.trim()) {
            // A text that was just made and left empty was never there: it is not a step to undo.
            this.annotations.set(this.annotations().filter((x) => x.id !== id));
            this.selectedId.set(null);
            this.changed.emit({ type: 'annotation' });

            return;
        }

        if (text === a.text) return;

        this.annotations.set(this.annotations().map((x) => (x.id === id ? { ...a, text, height: this.metrics.height(text, a.width, a.fontSize, a.fontFamily) } : x)));
        this.changed.emit({ type: 'annotation' });
    }

    // ---------------------------------------------------------------------------------------------
    // Keyboard
    // ---------------------------------------------------------------------------------------------

    protected onKeydown(event: KeyboardEvent): void {
        if (this.editingId() || this.readonly()) return;

        const target = event.target as HTMLElement;

        // Typing in a field is not for the editor.
        if (target.closest('input, select, textarea')) return;

        const mod = event.ctrlKey || event.metaKey;
        const key = event.key.toLowerCase();
        const id = this.selectedId();

        if (mod && key === 'z') {
            event.preventDefault();
            void (event.shiftKey ? this.redo() : this.undo());
        } else if (mod && key === 'y') {
            event.preventDefault();
            void this.redo();
        } else if (mod && key === 'd' && id) {
            event.preventDefault();
            this.duplicateSelected();
        } else if (mod) {
            return;
        } else if (target.closest('[role="toolbar"], nav')) {
            // The controls of the toolbar and the thumbnails have keys of their own.
            return;
        } else if ((event.key === 'Delete' || event.key === 'Backspace') && id) {
            event.preventDefault();
            this.removeSelected();
        } else if (event.key === 'Escape') {
            this.selectedId.set(null);
            this.tool.set('select');
        } else if (id && event.key.startsWith('Arrow')) {
            event.preventDefault();

            const step = event.shiftKey ? 10 : 1;
            const [dx, dy] = event.key === 'ArrowLeft' ? [-step, 0] : event.key === 'ArrowRight' ? [step, 0] : event.key === 'ArrowUp' ? [0, -step] : [0, step];

            this.remember();
            this.annotations.set(this.annotations().map((a) => (a.id === id ? moveAnnotation(a, dx, dy) : a)));
            this.changed.emit({ type: 'annotation' });
        } else if (event.key === 'PageDown') this.goTo(this.pageIndex() + 1);
        else if (event.key === 'PageUp') this.goTo(this.pageIndex() - 1);
        else if (event.key === 'Home') this.goTo(0);
        else if (event.key === 'End') this.goTo(this.pages().length - 1);
    }

    // ---------------------------------------------------------------------------------------------
    // Pictures
    // ---------------------------------------------------------------------------------------------

    /** Opens the picker of a picture; the picture goes where the point is. @internal */
    pickPicture(point: [number, number]): void {
        this.pendingPicture = point;
        this.imageInput().nativeElement.click();
    }

    /** @internal */
    requestSignature(): void {
        this.signatureRequested.emit();
    }

    protected onImagePicked(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];

        input.value = '';

        if (!file) return;

        if (file.size > MAX_PICTURE_CHARS * 0.75) {
            this.failed.emit({ message: this.text().pictureTooBig });

            return;
        }

        const reader = new FileReader();

        reader.onload = () => this.placePictureSafely(String(reader.result), this.pendingPicture[0], this.pendingPicture[1], 'image');
        reader.onerror = () => this.failed.emit({ message: this.text().pictureUnreadable });
        reader.readAsDataURL(file);
    }

    /** `placePicture` for what the user does: a picture that cannot be placed is reported, not thrown. @internal */
    placePictureSafely(dataUrl: string, x: number, y: number, type: 'image' | 'signature'): void {
        this.placePicture(dataUrl, x, y, type).catch((error) => !this.destroyed && this.failed.emit({ message: error instanceof Error ? error.message : this.text().picturePlaceFailed }));
    }

    /** Puts a picture on the page that is shown, with its top left at a point, scaled to fit a reasonable size. */
    async placePicture(dataUrl: string, x = 40, y = 40, type: 'image' | 'signature' = 'image'): Promise<PdfImageAnnotation> {
        if (dataUrl.length > MAX_PICTURE_CHARS) throw new Error(this.text().pictureTooBig);

        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();

            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error(this.text().pictureUnreadable));
            el.src = dataUrl;
        });

        if (image.naturalWidth * image.naturalHeight > MAX_PICTURE_PIXELS) throw new Error(this.text().pictureTooBig);

        const page = this.current();
        const maxWidth = Math.min(type === 'signature' ? 160 : 240, (page?.width ?? 240) - 8);
        const ratio = image.naturalHeight / Math.max(image.naturalWidth, 1);
        const width = Math.min(image.naturalWidth, maxWidth);
        const height = width * ratio;
        // A signature is centred on the click; a picture hangs from it.
        const px = Math.min(Math.max(type === 'signature' ? x - width / 2 : x, 0), Math.max((page?.width ?? width) - width, 0));
        const py = Math.min(Math.max(type === 'signature' ? y - height / 2 : y, 0), Math.max((page?.height ?? height) - height, 0));
        const added = this.addAnnotation<PdfImageAnnotation>({ page: this.pageIndex(), type, x: px, y: py, width, height, dataUrl });

        this.selectedId.set(added.id);
        this.tool.set('select');

        return added;
    }

    // ---------------------------------------------------------------------------------------------
    // View
    // ---------------------------------------------------------------------------------------------

    /** Shows a page. */
    goTo(index: number): void {
        const i = Math.min(Math.max(index, 0), Math.max(this.pages().length - 1, 0));

        if (i !== this.pageIndex()) {
            this.selectedId.set(null);
            this.pageIndex.set(i);
        }
    }

    /** Sets the zoom, within what the editor allows. */
    zoomTo(scale: number): void {
        this.scale.set(Math.min(Math.max(+scale.toFixed(3), MIN_SCALE), MAX_SCALE));
    }

    /** Zooms in a step. */
    zoomIn(): void {
        this.zoomTo(this.scale() * 1.25);
    }

    /** Zooms out a step. */
    zoomOut(): void {
        this.zoomTo(this.scale() / 1.25);
    }

    /** Zooms so that the page is as wide as the editor. */
    fitWidth(): void {
        const page = this.current();
        const width = this.stage()?.availableWidth() ?? 0;

        if (page && width > 0) this.zoomTo(width / page.width);
    }

    // ---------------------------------------------------------------------------------------------
    // Pages
    // ---------------------------------------------------------------------------------------------

    /** A change to the pages: the document is saved to bytes and opened again, and the annotations are moved to follow. */
    private async changePages(edit: Parameters<PdfSession['edit']>[0], annotations?: PdfAnnotation[], page?: number): Promise<void> {
        if (!this.session.bytes) return;

        this.remember();

        const before = this.annotations();

        try {
            const opened = await this.session.edit(edit);

            if (!opened || this.destroyed) return;

            if (this.pageIndex() >= opened.pages) this.pageIndex.set(Math.max(opened.pages - 1, 0));

            this.loaded.emit(opened);

            if (annotations) this.annotations.set(annotations);

            if (page != null) this.pageIndex.set(Math.min(Math.max(page, 0), this.pages().length - 1));

            this.selectedId.set(null);
            this.changed.emit({ type: 'page' });
        } catch (error) {
            // A failed change leaves the document as it was.
            this.history.discard();
            this.annotations.set(before);

            await this.session.recover();

            this.failed.emit({ message: error instanceof Error ? error.message : this.text().changeFailed });
        }
    }

    /** Turns a page by a multiple of 90 degrees, clockwise when positive. Defaults to the page that is shown. */
    rotateCurrentPage(by = 90, index = this.pageIndex()): Promise<void> {
        return this.changePages((doc) => rotatePageIn(doc, index, by));
    }

    /** Removes a page, and what is drawn on it. Defaults to the page that is shown. */
    async deleteCurrentPage(index = this.pageIndex()): Promise<void> {
        if (this.pages().length < 2) return;

        await this.changePages((doc) => deletePageIn(doc, index), afterDeletePage(this.annotations(), index), Math.min(index, this.pages().length - 2));
    }

    /** Moves a page from a position to another. What is drawn on it goes with it. */
    async movePage(from: number, to: number): Promise<void> {
        if (from === to || from < 0 || to < 0 || from >= this.pages().length || to >= this.pages().length) return;

        await this.changePages((doc) => movePageIn(doc, from, to), afterMovePage(this.annotations(), from, to), to);
    }

    /** Adds an empty page after the one that is shown, or at a position. */
    async addBlankPage(at = this.pageIndex() + 1): Promise<void> {
        await this.changePages((doc) => insertBlankPage(doc, at), afterInsertPage(this.annotations(), at), at);
    }

    /** Merges another PDF in, at a position, after the shown page by default. Returns how many pages came in. */
    async merge(source: Blob | ArrayBuffer | Uint8Array, at = this.pageIndex() + 1): Promise<number> {
        const bytes = source instanceof Blob ? new Uint8Array(await source.arrayBuffer()) : source instanceof Uint8Array ? source : new Uint8Array(source);
        let added = 0;
        const count = pageCount(await loadPdf(bytes));

        await this.changePages(async (doc) => void (added = await mergePdf(doc, bytes, at)), afterInsertPage(this.annotations(), at, count), at);

        return added;
    }

    /** Opens the picker of the PDF to merge. @internal */
    pickDocument(): void {
        this.mergeInput().nativeElement.click();
    }

    protected onMergePicked(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];

        input.value = '';

        if (file) void this.merge(file);
    }

    /** A new file made of some of the pages, with the annotations and the form of those pages. */
    async extract(pages: number[]): Promise<Uint8Array> {
        const done = await this.save();

        return extractPages(await loadPdf(done), pages);
    }

    // ---------------------------------------------------------------------------------------------
    // Form
    // ---------------------------------------------------------------------------------------------

    /** Sets the value of a field of the form. */
    setFormValue(name: string, value: PdfFormValues[string]): void {
        this.formValues.set({ ...this.formValues(), [name]: value });
        this.changed.emit({ type: 'form' });
    }

    // ---------------------------------------------------------------------------------------------
    // Saving
    // ---------------------------------------------------------------------------------------------

    /** Makes the new file: the pages, the form filled in and the annotations written into the pages. */
    async save(): Promise<Uint8Array> {
        const bytes = this.session.bytes;

        if (!bytes) throw new Error(this.text().noDocumentError);

        // Only the values that were set are written: a field the user did not touch keeps what the file has.
        const out = await exportPdf(bytes, { annotations: this.annotations(), formValues: this.formValues(), flatten: this.flatten(), unicodeFont: this.metrics.unicodeBytes });

        this.saved.emit(out);

        return out;
    }

    /** The new file as a `Blob`. */
    async saveAsBlob(): Promise<Blob> {
        return new Blob([(await this.save()) as BlobPart], { type: 'application/pdf' });
    }

    /** Makes the new file and has the browser download it. */
    async download(fileName = this.fileName()): Promise<void> {
        const blob = await this.saveAsBlob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = fileName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    /** The bytes of the document as they are now, without the annotations: after the page changes, before the drawing. */
    getBytes(): Uint8Array | null {
        return this.session.bytes ? this.session.bytes.slice() : null;
    }

    /** Moves the focus onto the editor. */
    focus(): void {
        (this.el.nativeElement as HTMLElement).focus();
    }
}

/**
 * @group Modules
 */
@NgModule({
    imports: [PdfEditor, SharedModule],
    exports: [PdfEditor, SharedModule]
})
export class PdfEditorModule {}
