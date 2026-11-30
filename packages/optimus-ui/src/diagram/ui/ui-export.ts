import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, output, signal, untracked, ViewEncapsulation } from '@angular/core';
import type { DiagramExportDiagnostic, DiagramExportOptions, DiagramExportResult, DiagramExportScene, DiagramPrintOptions, DiagramRasterConsumer, DiagramRasterOptions, DiagramRenderedExportSource } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from '../context';
import { captureDiagramRenderedScene } from '../core/export-source';
import { createDiagramExportScene, serializeDiagramSvg } from '../core/export-svg';
import { createDiagramPrintPlan, prepareDiagramPrintDocument } from '../core/print-plan';
import { renderDiagramRaster } from '../core/raster-render';
import { findDiagramExportSources } from '../diagram-viewport';
import type { DiagramDownloaded, DiagramPrintState, PrintResult, RasterResult, SvgResult } from './ui-types';

/** The export options of the core: the output panels add nothing to them. */
export type DiagramOutputExportOptions = DiagramExportOptions;

const failure = (code: string, message: string): { ok: false; diagnostics: DiagramExportDiagnostic[] } => ({ ok: false, diagnostics: [{ severity: 'error', code, message }] });
const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
const firstError = (diagnostics: readonly DiagramExportDiagnostic[], fallback: string): string => diagnostics.find((d) => d.severity === 'error')?.message ?? fallback;

/** Starts a browser download of a blob. */
export function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// eslint-disable-next-line no-control-regex
const UNSAFE_FILENAME = /[\u0000-\u001f\u007f/\\:*?"<>|]/g;

/** A file name without path or control characters, bounded in length, with the extension of its format. */
export function diagramOutputFilename(name: string, extensions: readonly string[], fallback: string): string {
    const cleaned = name.replace(UNSAFE_FILENAME, '').trim().slice(0, 120) || fallback;
    const lower = cleaned.toLowerCase();

    return extensions.some((extension) => lower.endsWith(`.${extension}`)) ? cleaned : `${cleaned}.${extensions[0]}`;
}

/**
 * The scene a transport works from: the capture of a rendered viewport when a source is given or the control sits in a root with one viewport, otherwise the
 * detached projection of the model.
 */
async function createScene(value: unknown, options: DiagramExportOptions, source: DiagramRenderedExportSource | undefined, host: Element, rooted: boolean, signal: AbortSignal): Promise<DiagramExportResult<DiagramExportScene>> {
    let chosen = source;

    if (!chosen && rooted) {
        const root = host.closest('p-diagram-root');

        if (root) {
            const found = findDiagramExportSources(root);

            if (found.length !== 1) return failure('render-source-ambiguous', found.length ? 'The root owns several viewports; pass the source of one of them.' : 'The root owns no mounted viewport to export.');

            chosen = found[0];
        }
    }

    return chosen ? captureDiagramRenderedScene(value, { ...options, signal }, chosen) : createDiagramExportScene(value, { ...options, signal });
}

// SVG

/**
 * Creates the standalone SVG of a model snapshot, one document per selected page, and downloads one page per user action.
 * Inputs are snapshots: the store, the selection and the history are never changed.
 * @group Components
 */
@Component({
    selector: 'p-diagram-svg-export',
    exportAs: 'diagramSvgExport',
    standalone: true,
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: contents' }
})
export class DiagramSvgExport {
    readonly value = input<unknown>(null);
    readonly options = input<DiagramExportOptions>({});
    readonly source = input<DiagramRenderedExportSource | undefined>(undefined);
    readonly filename = input('diagram.svg');
    readonly exported = output<SvgResult>();
    readonly downloaded = output<DiagramDownloaded>();
    readonly result = signal<SvgResult | null>(null);
    readonly busy = signal(false);
    readonly downloadError = signal('');

    private controller: AbortController | null = null;
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly rooted = !!inject(DIAGRAM_CONTEXT, { optional: true });

    constructor() {
        inject(DestroyRef).onDestroy(() => this.cancel());

        // A result belongs to the inputs it was made from.
        effect(() => {
            this.value();
            this.options();
            this.source();

            untracked(() => this.result.set(null));
        });
    }

    cancel = (): void => {
        this.controller?.abort();
        this.controller = null;
        this.busy.set(false);
    };

    async export(): Promise<SvgResult> {
        this.cancel();

        const controller = (this.controller = new AbortController());

        this.busy.set(true);
        this.downloadError.set('');

        let result: SvgResult;

        try {
            const scene = await createScene(this.value(), this.options(), this.source(), this.element, this.rooted, controller.signal);

            if (scene.ok === false) result = scene;
            else {
                const out = serializeDiagramSvg(scene.value as DiagramExportScene, this.options().limits);

                result = out.ok === true ? { ok: true, value: out.value, diagnostics: [...scene.diagnostics, ...out.diagnostics] } : { ok: false, diagnostics: [...scene.diagnostics, ...out.diagnostics] };
            }
        } catch (error) {
            result = failure('export-failed', messageOf(error));
        }

        // A newer export or a cancel owns the state now.
        if (this.controller !== controller) return failure('cancelled', 'The export was cancelled.');

        this.controller = null;
        this.busy.set(false);
        this.result.set(result);
        this.exported.emit(result);

        return result;
    }

    /** Downloads one page per user action; omit `pageId` to choose the first selected page. */
    async download(pageId?: string): Promise<void> {
        this.downloadError.set('');

        const current = this.result();
        const result = current && current.ok === true ? current : await this.export();

        if (result.ok === false) {
            this.downloadError.set(firstError(result.diagnostics, 'The export failed.'));

            return;
        }

        const document = pageId ? result.value.find((doc) => doc.pageId === pageId) : result.value[0];

        if (!document) {
            this.downloadError.set('The page is not part of the output.');

            return;
        }

        const filename = diagramOutputFilename(this.filename(), ['svg'], 'diagram.svg');

        downloadBlob(new Blob([document.svg], { type: 'image/svg+xml;charset=utf-8' }), filename);
        this.downloaded.emit({ filename, pageId: document.pageId, bytes: document.bytes });
    }
}

// Raster

/**
 * Creates PNG or JPEG images of a model snapshot. The scene is drawn on a canvas tile by tile and each encoded tile goes to an awaited consumer; this owner keeps
 * no tiles. `download()` collects the single image of an output that is not tiled.
 * @group Components
 */
@Component({
    selector: 'p-diagram-raster-export',
    exportAs: 'diagramRasterExport',
    standalone: true,
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: contents' }
})
export class DiagramRasterExport {
    readonly value = input<unknown>(null);
    readonly options = input<DiagramExportOptions>({});
    readonly source = input<DiagramRenderedExportSource | undefined>(undefined);
    readonly raster = input<DiagramRasterOptions>({ format: 'png' });
    readonly filename = input('diagram');
    readonly exported = output<RasterResult>();
    readonly downloaded = output<DiagramDownloaded>();
    readonly result = signal<RasterResult | null>(null);
    readonly busy = signal(false);
    readonly downloadError = signal('');

    private controller: AbortController | null = null;
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly rooted = !!inject(DIAGRAM_CONTEXT, { optional: true });

    constructor() {
        inject(DestroyRef).onDestroy(() => this.cancel());

        effect(() => {
            this.value();
            this.options();
            this.source();
            this.raster();

            untracked(() => this.result.set(null));
        });
    }

    cancel = (): void => {
        this.controller?.abort();
        this.controller = null;
        this.busy.set(false);
    };

    /**
     * Renders the image. Every encoded chunk is awaited by `consumer`; a failure or cancellation can come after earlier chunks were delivered, so commit persisted
     * tiles only on `ok: true`. Without a consumer the chunks are encoded and dropped, which checks that the output can be created.
     */
    async export(consumer?: DiagramRasterConsumer): Promise<RasterResult> {
        this.cancel();

        const controller = (this.controller = new AbortController());

        this.busy.set(true);
        this.downloadError.set('');

        let result: RasterResult;

        try {
            const scene = await createScene(this.value(), this.options(), this.source(), this.element, this.rooted, controller.signal);

            if (scene.ok === false) result = scene;
            else {
                const out = await renderDiagramRaster(scene.value as DiagramExportScene, this.raster(), consumer ?? (() => undefined), controller.signal);

                result = out.ok === true ? { ok: true, value: out.value, diagnostics: [...scene.diagnostics, ...out.diagnostics] } : { ok: false, diagnostics: [...scene.diagnostics, ...out.diagnostics] };
            }
        } catch (error) {
            result = failure('export-failed', messageOf(error));
        }

        if (this.controller !== controller) return failure('cancelled', 'The export was cancelled.');

        this.controller = null;
        this.busy.set(false);
        this.result.set(result);
        this.exported.emit(result);

        return result;
    }

    /** One image only. A tiled or multi-page output has to be persisted by the application through `export(consumer)`. */
    async download(): Promise<void> {
        this.downloadError.set('');

        if (this.raster().mode === 'tiles') {
            this.downloadError.set('A tiled output cannot be downloaded as one image; stream it with export(consumer).');

            return;
        }

        const chunks: { blob: Blob; pageId: string }[] = [];
        const result = await this.export((chunk) => {
            chunks.push({ blob: chunk.blob, pageId: chunk.tile.pageId });
        });

        if (result.ok === false) {
            this.downloadError.set(firstError(result.diagnostics, 'The export failed.'));

            return;
        }

        if (chunks.length !== 1) {
            this.downloadError.set('A multi-page output cannot be downloaded as one image.');

            return;
        }

        const [image] = chunks;
        const jpeg = this.raster().format === 'jpeg';
        const filename = diagramOutputFilename(this.filename(), jpeg ? ['jpg', 'jpeg'] : ['png'], jpeg ? 'diagram.jpg' : 'diagram.png');

        downloadBlob(image.blob, filename);
        this.downloaded.emit({ filename, pageId: image.pageId, bytes: image.blob.size });
    }
}

// Print

/**
 * Prepares print sheets of a model snapshot in an isolated iframe, then requests the browser print dialog from an explicit user action.
 * A change of the value, the options or the settings invalidates the prepared output.
 * @group Components
 */
@Component({
    selector: 'p-diagram-print',
    exportAs: 'diagramPrint',
    standalone: true,
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: contents' }
})
export class DiagramPrint {
    readonly value = input<unknown>(null);
    readonly options = input<DiagramExportOptions>({});
    readonly source = input<DiagramRenderedExportSource | undefined>(undefined);
    readonly printOptions = input<DiagramPrintOptions>({});
    readonly prepared = output<PrintResult>();
    readonly requested = output<{ pages: number }>();
    readonly rendering = output<{ pages: number }>();
    readonly closed = output<void>();
    readonly result = signal<PrintResult | null>(null);
    readonly state = signal<DiagramPrintState>('idle');
    readonly error = signal('');

    private handle: { print(): void; close(): void; pageCount: number } | null = null;
    private controller: AbortController | null = null;
    private silent = false;
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly rooted = !!inject(DIAGRAM_CONTEXT, { optional: true });

    constructor() {
        inject(DestroyRef).onDestroy(() => this.release());

        // Prepared sheets belong to the inputs they were made from.
        effect(() => {
            this.value();
            this.options();
            this.source();
            this.printOptions();

            untracked(() => {
                if (this.state() === 'ready' || this.state() === 'error') this.cancel();
            });
        });
    }

    /** Aborts preparation and releases the prepared document. A physical job the user already submitted is not revoked. */
    cancel(): void {
        const was = this.state();

        this.release();

        if (was !== 'idle' && was !== 'closed') {
            this.state.set('idle');
            this.result.set(null);
        }
    }

    async prepare(): Promise<PrintResult> {
        this.release();

        const controller = (this.controller = new AbortController());

        this.state.set('preparing');
        this.error.set('');

        let result: PrintResult;

        try {
            const scene = await createScene(this.value(), this.options(), this.source(), this.element, this.rooted, controller.signal);

            if (scene.ok === false) result = scene;
            else {
                const plan = createDiagramPrintPlan(scene.value as DiagramExportScene, this.printOptions());

                if (plan.ok === false) result = { ok: false, diagnostics: [...scene.diagnostics, ...plan.diagnostics] };
                else {
                    const pages = plan.value.pages.length;
                    const handle = await prepareDiagramPrintDocument(
                        plan.value,
                        scene.value as DiagramExportScene,
                        document,
                        controller.signal,
                        () => {
                            if (this.handle === handle) this.handle = null;

                            if (this.silent) return;

                            this.state.set('closed');
                            this.closed.emit();
                        },
                        () => {
                            if (this.silent) return;

                            this.state.set('rendering');
                            this.rendering.emit({ pages });
                        },
                        Date.now() + plan.value.limits.timeoutMs
                    );

                    if (controller.signal.aborted) handle.close();
                    else this.handle = handle;

                    result = { ok: true, value: plan.value, diagnostics: [...scene.diagnostics, ...plan.diagnostics] };
                }
            }
        } catch (error) {
            result = failure(controller.signal.aborted ? 'cancelled' : 'print-failed', messageOf(error));
        }

        if (this.controller !== controller) return failure('cancelled', 'The preparation was cancelled.');

        this.controller = null;
        this.result.set(result);

        if (result.ok === true) this.state.set('ready');
        else {
            this.error.set(firstError(result.diagnostics, 'The print preparation failed.'));
            this.state.set('error');
        }

        this.prepared.emit(result);

        return result;
    }

    /** Requests the browser print UI. Call it directly from a click handler so the browser honors the user gesture. */
    print(): void {
        const handle = this.handle;

        if (this.state() !== 'ready' || !handle) return;

        this.state.set('requested');
        this.requested.emit({ pages: handle.pageCount });

        try {
            handle.print();
        } catch (error) {
            this.error.set(messageOf(error));
            this.state.set('error');
        }
    }

    private release(): void {
        this.controller?.abort();
        this.controller = null;

        const handle = this.handle;

        this.handle = null;
        this.silent = true;

        try {
            handle?.close();
        } finally {
            this.silent = false;
        }
    }
}
