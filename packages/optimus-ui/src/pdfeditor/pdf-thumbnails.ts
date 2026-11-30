import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, PLATFORM_ID, signal, untracked, ViewEncapsulation } from '@angular/core';
import { Bind } from '@openng/optimus-ui/bind';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { PDF_EDITOR } from './pdf-context';
import { renderPage, type PdfView } from './pdf-backend';

/** The width a thumbnail is drawn at, in CSS pixels. */
const THUMBNAIL_WIDTH = 112;
/** A thumbnail is never drawn bigger than this share of the page, so that a tiny page is not blown up. */
const THUMBNAIL_MAX_SCALE = 0.5;

/**
 * The rail of page thumbnails. A thumbnail is drawn when it comes into view, one at a time, so that a long file does not flood the
 * renderer; a page can be chosen with a click or the arrow keys and moved by dragging it to another place.
 *
 * @group Components
 */
@Component({
    selector: 'p-pdfeditor-thumbnails',
    standalone: true,
    imports: [Bind, Skeleton],
    template: `
        <nav data-scope="pdfeditor" data-part="sidebar" [class]="ctx.cx('sidebar')" [attr.aria-label]="text().pages" [pBind]="ctx.ptm('sidebar')" (keydown)="onKeydown($event)">
            @for (p of pages(); track p.index) {
                <button
                    type="button"
                    data-scope="pdfeditor"
                    data-part="thumbnail"
                    [class]="ctx.cx('thumbnail', { active: p.index === pageIndex() })"
                    [class.p-pdfeditor-thumbnail-over]="dropTarget() === p.index"
                    [pBind]="ctx.ptm('thumbnail', { context: { active: p.index === pageIndex() } })"
                    [attr.data-index]="p.index"
                    [attr.aria-label]="ctx.fill(text().page, { page: p.index + 1 })"
                    [attr.aria-current]="p.index === pageIndex() ? 'page' : null"
                    [tabindex]="p.index === pageIndex() ? 0 : -1"
                    [draggable]="!ctx.readonly()"
                    (click)="ctx.goTo(p.index)"
                    (dragstart)="onDragStart($event, p.index)"
                    (dragover)="onDragOver($event, p.index)"
                    (dragleave)="dropTarget.set(-1)"
                    (drop)="onDrop($event, p.index)"
                    (dragend)="dragEnd()"
                >
                    <span [class]="ctx.cx('thumbnailPreview')" [style.width.px]="previewWidth(p.width)" [style.height.px]="previewWidth(p.width) * (p.height / p.width)">
                        <canvas data-thumbnail [attr.data-index]="p.index"></canvas>
                        @if (!drawn().has(p.index)) {
                            <p-skeleton [class]="ctx.cx('thumbnailSkeleton')" width="100%" height="100%" borderRadius="0" />
                        }
                    </span>
                    <span [class]="ctx.cx('thumbnailLabel')">{{ p.index + 1 }}</span>
                </button>
            }
        </nav>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: contents' }
})
export class PdfThumbnails {
    protected readonly ctx = inject(PDF_EDITOR);
    private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

    protected readonly text = this.ctx.text;
    protected readonly pages = this.ctx.pages;
    protected readonly pageIndex = this.ctx.pageIndex;
    protected readonly dropTarget = signal(-1);
    /** The pages whose thumbnail has been drawn at least once: the others show a skeleton. */
    protected readonly drawn = signal<ReadonlySet<number>>(new Set());

    private token = 0;
    private destroyed = false;
    private observer: IntersectionObserver | null = null;
    private queue: Promise<void> = Promise.resolve();
    private readonly drawnWith = new WeakMap<HTMLCanvasElement, PdfView>();
    private dragFrom = -1;

    constructor() {
        // New pages or a new document: draw what is in view, and the rest as it comes into it.
        effect(() => {
            const view = this.ctx.view();

            this.pages();
            untracked(() => void this.observe(view));
        });

        // The page that is shown is kept in sight in the rail.
        effect(() => {
            const index = this.pageIndex();

            this.pages();
            untracked(() =>
                queueMicrotask(() => {
                    if (this.destroyed) return;

                    this.el.nativeElement.querySelector<HTMLElement>(`button[data-index="${index}"]`)?.scrollIntoView?.({ block: 'nearest' });
                })
            );
        });

        inject(DestroyRef).onDestroy(() => {
            this.destroyed = true;
            this.token++;
            this.observer?.disconnect();
            this.observer = null;
        });
    }

    /** The width of the preview of a page, in CSS pixels. */
    protected previewWidth(pageWidth: number): number {
        return Math.round(pageWidth * this.scaleOf(pageWidth));
    }

    private scaleOf(pageWidth: number): number {
        return Math.min(THUMBNAIL_WIDTH / Math.max(pageWidth, 1), THUMBNAIL_MAX_SCALE);
    }

    private async observe(view: PdfView | null): Promise<void> {
        const token = ++this.token;

        this.observer?.disconnect();
        this.observer = null;

        if (!view || !this.browser) return;

        // The thumbnails are in the DOM once the rail has rendered.
        await new Promise((resolve) => setTimeout(resolve, 0));

        if (token !== this.token || this.destroyed) return;

        const canvases = Array.from(this.el.nativeElement.querySelectorAll<HTMLCanvasElement>('canvas[data-thumbnail]'));
        const draw = (canvas: HTMLCanvasElement) => {
            if (this.drawnWith.get(canvas) === view) return;

            // One at a time: the renderer draws pages in sequence anyway, and a long file does not flood it.
            this.queue = this.queue.then(async () => {
                const index = Number(canvas.dataset['index']);
                const info = this.pages()[index];

                if (token !== this.token || this.destroyed || !info || this.drawnWith.get(canvas) === view) return;

                this.drawnWith.set(canvas, view);

                try {
                    await renderPage(view, index, canvas, this.scaleOf(info.width), this.browser ? window.devicePixelRatio || 1 : 1).promise;

                    if (!this.destroyed) this.drawn.update((set) => new Set(set).add(index));
                } catch {
                    // A thumbnail that fails is left empty.
                }
            });
        };

        if (typeof IntersectionObserver === 'undefined') {
            canvases.forEach(draw);

            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;

                    observer.unobserve(entry.target);
                    draw(entry.target as HTMLCanvasElement);
                }
            },
            { root: null, rootMargin: '200px' }
        );

        this.observer = observer;
        canvases.forEach((canvas) => observer.observe(canvas));
    }

    protected onKeydown(event: KeyboardEvent): void {
        const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
        const last = this.pages().length - 1;
        const to = event.key === 'Home' ? 0 : event.key === 'End' ? last : step ? Math.min(Math.max(this.pageIndex() + step, 0), last) : -1;

        if (to < 0) return;

        event.preventDefault();
        event.stopPropagation();
        this.ctx.goTo(to);
        queueMicrotask(() => this.el.nativeElement.querySelector<HTMLElement>(`button[data-index="${to}"]`)?.focus());
    }

    protected onDragStart(event: DragEvent, index: number): void {
        this.dragFrom = index;
        event.dataTransfer?.setData('text/plain', String(index));

        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    }

    protected onDragOver(event: DragEvent, index: number): void {
        if (this.dragFrom < 0) return;

        event.preventDefault();
        this.dropTarget.set(index);
    }

    protected onDrop(event: DragEvent, index: number): void {
        event.preventDefault();
        this.dropTarget.set(-1);

        const from = this.dragFrom;

        this.dragFrom = -1;

        if (from >= 0) void this.ctx.movePage(from, index);
    }

    protected dragEnd(): void {
        this.dragFrom = -1;
        this.dropTarget.set(-1);
    }
}
