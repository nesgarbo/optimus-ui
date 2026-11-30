import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, PLATFORM_ID, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { Bind } from '@openng/optimus-ui/bind';
import { Message } from '@openng/optimus-ui/message';
import { ProgressSpinner } from '@openng/optimus-ui/progressspinner';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { renderPage, viewPageCount, type PageRender, type PdfView } from './pdf-backend';
import { PdfAnnotationLayer } from './pdf-annotations';
import { PDF_EDITOR } from './pdf-context';
import { PdfFieldLayer } from './pdf-fields';

/**
 * The area the page is shown in: the canvas the page is drawn on, the annotations over it and the fields of the form over those.
 * It also says what there is to say when there is no page: that a document is loading, could not be opened, or is not there.
 *
 * @group Components
 */
@Component({
    selector: 'p-pdfeditor-stage',
    standalone: true,
    imports: [Bind, Message, ProgressSpinner, Skeleton, PdfAnnotationLayer, PdfFieldLayer],
    template: `
        <div #stage data-scope="pdfeditor" data-part="stage" [class]="ctx.cx('stage')" [pBind]="ctx.ptm('stage')" tabindex="-1" (wheel)="onWheel($event)">
            @if (!pages().length) {
                <div [class]="ctx.cx('placeholder')">
                    @if (ctx.loading()) {
                        <p-progressspinner strokeWidth="3" [ariaLabel]="text().loading" [style]="{ width: '2rem', height: '2rem' }" />
                        <span class="p-pdfeditor-empty-message">{{ text().loading }}</span>
                    } @else if (ctx.failure()) {
                        <p-message severity="error" [text]="ctx.failure()" />
                    } @else {
                        <i class="pi pi-file-pdf p-pdfeditor-placeholder-icon" aria-hidden="true"></i>
                        <span class="p-pdfeditor-empty-message">{{ text().noDocument }}</span>
                    }
                </div>
            }
            <div data-scope="pdfeditor" data-part="page" [class]="ctx.cx('page')" [pBind]="ctx.ptm('page')" [hidden]="!pages().length" [style.width.px]="pixelWidth()" [style.height.px]="pixelHeight()">
                <canvas #canvas [class]="ctx.cx('canvas')" role="img" [attr.aria-label]="ctx.fill(text().pageOf, { page: ctx.pageIndex() + 1, count: pages().length })"></canvas>
                @if (!ready() && pages().length) {
                    <p-skeleton [class]="ctx.cx('pageSkeleton')" width="100%" height="100%" borderRadius="0" />
                }
                @if (ctx.current()) {
                    <p-pdfeditor-annotations />
                    <p-pdfeditor-fields />
                }
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: contents' }
})
export class PdfStage {
    protected readonly ctx = inject(PDF_EDITOR);
    private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
    private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly stageRef = viewChild<ElementRef<HTMLElement>>('stage');

    protected readonly text = this.ctx.text;
    protected readonly pages = this.ctx.pages;
    protected readonly pixelWidth = computed(() => (this.ctx.current()?.width ?? 0) * this.ctx.scale());
    protected readonly pixelHeight = computed(() => (this.ctx.current()?.height ?? 0) * this.ctx.scale());
    /** `false` until the page of the current document has been drawn once. */
    protected readonly ready = signal(false);

    private render: PageRender | null = null;
    private destroyed = false;
    private shown: PdfView | null = null;

    constructor() {
        // The page, the zoom or a new document redraws the page. The effect lives with the stage: it needs the canvas.
        effect(() => {
            const view = this.ctx.view();
            const index = this.ctx.pageIndex();
            const scale = this.ctx.scale();

            this.pages();
            this.canvasRef();
            untracked(() => this.draw(view, index, scale));
        });

        inject(DestroyRef).onDestroy(() => {
            this.destroyed = true;
            this.render?.cancel();
        });
    }

    /** Width the page can take: the width of the area less its padding. */
    availableWidth(): number {
        const stage = this.stageRef()?.nativeElement;

        if (!stage) return 0;

        const style = getComputedStyle(stage);

        return stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    }

    /** Moves the focus onto the area. */
    focus(): void {
        this.stageRef()?.nativeElement.focus({ preventScroll: true });
    }

    /** Ctrl or Cmd with the wheel zooms, as it does in a browser. */
    protected onWheel(event: WheelEvent): void {
        if (!(event.ctrlKey || event.metaKey) || !this.pages().length) return;

        event.preventDefault();
        this.ctx.zoomTo(this.ctx.scale() * (event.deltaY < 0 ? 1.1 : 1 / 1.1));
    }

    private draw(view: PdfView | null, index: number, scale: number): void {
        const canvas = this.canvasRef()?.nativeElement;
        const previous = this.render;

        previous?.cancel();
        this.render = null;

        if (view !== this.shown) {
            this.shown = view;
            this.ready.set(false);
        }

        if (!view || !canvas || !this.browser || index < 0 || index >= viewPageCount(view)) return;

        // The canvas is resized by the drawing, and a canvas takes one drawing at a time: the new one waits for the old to stop.
        let cancelled = false;
        let inner: PageRender | null = null;
        const render: PageRender = {
            promise: (async () => {
                await previous?.promise.catch(() => undefined);

                if (cancelled || this.destroyed) return;

                inner = renderPage(view, index, canvas, scale, window.devicePixelRatio || 1);

                await inner.promise;

                if (!cancelled && !this.destroyed) this.ready.set(true);
            })(),
            cancel: () => {
                cancelled = true;
                inner?.cancel();
            }
        };

        this.render = render;
        render.promise.catch((error) => !this.destroyed && !cancelled && this.ctx.reportFailure(String(error?.message ?? error)));
    }
}
