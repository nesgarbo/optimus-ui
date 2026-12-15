import { isPlatformBrowser } from '@angular/common';
import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, effect, ElementRef, forwardRef, inject, input, model, NgModule, numberAttribute, output, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { blockBodyScroll, unblockBodyScroll } from '@openng/optimus-ui/dom';
import type { ImageViewerItem, ImageViewerLabels, ImageViewerPassThrough } from '@openng/optimus-ui/types/imageviewer';
import { ImageViewerStyle } from './style/imageviewerstyle';

const english: ImageViewerLabels = {
    toolbar: 'Image tools',
    close: 'Close',
    previous: 'Previous image',
    next: 'Next image',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
    flipHorizontal: 'Flip horizontally',
    flipVertical: 'Flip vertically',
    reset: 'Reset view',
    download: 'Download',
    loadError: 'The image could not be loaded',
    thumbnails: 'Images',
    counter: '{0} of {1}'
};

type ToolId = 'zoomOut' | 'zoomIn' | 'rotateLeft' | 'rotateRight' | 'flipHorizontal' | 'flipVertical' | 'reset';

/** A drag shorter than this is a click. */
const DRAG_THRESHOLD = 4;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Full screen viewer for one image or a gallery: zoom with the wheel, a pinch or a double click,
 * drag to pan, rotate, flip, thumbnails, captions and the keyboard. It opens in the top layer of
 * the browser, so no ancestor can clip or cover it.
 * @group Components
 */
@Component({
    selector: 'p-imageviewer, p-image-viewer',
    standalone: true,
    imports: [Bind],
    templateUrl: './imageviewer.html',
    providers: [ImageViewerStyle, { provide: PARENT_INSTANCE, useExisting: forwardRef(() => ImageViewer) }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    hostDirectives: [Bind],
    host: { '[class]': 'cx("root")', 'data-scope': 'imageviewer', 'data-part': 'root', '(window:resize)': 'measure()' }
})
export class ImageViewer extends BaseComponent<ImageViewerPassThrough> {
    componentName = 'ImageViewer';
    _componentStyle = inject(ImageViewerStyle);
    private readonly bind = inject(Bind, { self: true });
    private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
    private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
    private readonly image = viewChild<ElementRef<HTMLImageElement>>('image');

    readonly icons: Record<ToolId | 'close' | 'previous' | 'next' | 'download', string> = {
        close: 'M6 6l12 12M18 6L6 18',
        previous: 'M15 5l-7 7 7 7',
        next: 'M9 5l7 7-7 7',
        zoomIn: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0M21 21l-4.5-4.5M8 11h6M11 8v6',
        zoomOut: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0M21 21l-4.5-4.5M8 11h6',
        rotateLeft: 'M3 4v5h5M3.5 9A9 9 0 1 1 3 13',
        rotateRight: 'M21 4v5h-5M20.5 9A9 9 0 1 0 21 13',
        flipHorizontal: 'M12 3v18M8 7L3 12l5 5V7zM16 7l5 5-5 5V7z',
        flipVertical: 'M3 12h18M7 8l5-5 5 5H7zM7 16l5 5 5-5H7z',
        reset: 'M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4',
        download: 'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5'
    };

    /** Images to show. @group Props */
    readonly images = input<readonly ImageViewerItem[]>([]);
    /** Whether the viewer is open. Supports `[(visible)]`. @group Props */
    readonly visible = model(false);
    /** Position of the shown image. Supports `[(index)]`. @group Props */
    readonly index = model(0);
    /** Shows the thumbnail strip when there is more than one image. @group Props */
    readonly showThumbnails = input(true, { transform: booleanAttribute });
    /** Goes from the last image to the first and back. @group Props */
    readonly loop = input(false, { transform: booleanAttribute });
    /** Closes the viewer when the empty area around the image is clicked. @group Props */
    readonly closeOnBackdrop = input(true, { transform: booleanAttribute });
    /** Smallest zoom, relative to the image fitted to the screen. @group Props */
    readonly minZoom = input(1, { transform: numberAttribute });
    /** Largest zoom, relative to the image fitted to the screen. @group Props */
    readonly maxZoom = input(8, { transform: numberAttribute });
    /** Zoom added by the zoom buttons and the plus and minus keys. @group Props */
    readonly zoomStep = input(0.5, { transform: numberAttribute });
    /** Texts, for translation. @group Props */
    readonly labels = input<Partial<ImageViewerLabels>>({});
    /** Accessible name of the viewer. @group Props */
    readonly ariaLabel = input('Image viewer', { alias: 'aria-label' });
    /** Emitted when the viewer opens. @group Emits */
    readonly onShow = output<void>();
    /** Emitted when the viewer closes. @group Emits */
    readonly onHide = output<void>();

    readonly zoom = signal(1);
    readonly panX = signal(0);
    readonly panY = signal(0);
    readonly rotation = signal(0);
    readonly flipX = signal(false);
    readonly flipY = signal(false);
    readonly dragging = signal(false);
    readonly loaded = signal(false);
    readonly failed = signal(false);
    private readonly fit = signal(1);

    readonly text = computed(() => ({ ...english, ...this.labels() }));
    readonly count = computed(() => this.images().length);
    readonly position = computed(() => clamp(Math.trunc(this.index()) || 0, 0, Math.max(0, this.count() - 1)));
    readonly current = computed<ImageViewerItem | undefined>(() => this.images()[this.position()]);
    readonly counter = computed(() =>
        this.text()
            .counter.replace('{0}', String(this.position() + 1))
            .replace('{1}', String(this.count()))
    );
    readonly canPrevious = computed(() => this.count() > 1 && (this.loop() || this.position() > 0));
    readonly canNext = computed(() => this.count() > 1 && (this.loop() || this.position() < this.count() - 1));
    readonly transform = computed(() => `translate(${this.panX()}px, ${this.panY()}px) rotate(${this.rotation()}deg) scale(${(this.flipX() ? -1 : 1) * this.fit() * this.zoom()}, ${(this.flipY() ? -1 : 1) * this.fit() * this.zoom()})`);
    readonly tools = computed(() => {
        const zoom = this.zoom();
        const list: { id: ToolId; run: () => void; disabled: boolean }[] = [
            { id: 'zoomOut', run: () => this.zoomBy(-this.zoomStep()), disabled: zoom <= this.minZoom() },
            { id: 'zoomIn', run: () => this.zoomBy(this.zoomStep()), disabled: zoom >= this.maxZoom() },
            { id: 'rotateLeft', run: () => this.rotate(-90), disabled: false },
            { id: 'rotateRight', run: () => this.rotate(90), disabled: false },
            { id: 'flipHorizontal', run: () => this.flipX.update((v) => !v), disabled: false },
            { id: 'flipVertical', run: () => this.flipY.update((v) => !v), disabled: false },
            { id: 'reset', run: () => this.reset(), disabled: false }
        ];

        return list;
    });

    private readonly pointers = new Map<number, { x: number; y: number }>();
    private pinch?: { distance: number; zoom: number };
    private travelled = 0;
    private downOnStage = false;

    constructor() {
        super();
        effect(() => {
            const element = this.dialog()?.nativeElement;
            const visible = this.visible();

            if (!element || !isPlatformBrowser(this.platformId) || typeof element.showModal !== 'function') return;

            untracked(() => {
                if (visible && !element.open) {
                    element.showModal();
                    blockBodyScroll();
                    this.onShow.emit();
                } else if (!visible && element.open) {
                    element.close();
                    unblockBodyScroll();
                    this.onHide.emit();
                }
            });
        });
        effect(() => {
            // A new image starts from the fitted view.
            this.current();
            untracked(() => {
                this.reset();
                this.loaded.set(false);
                this.failed.set(false);
            });
        });
        effect(() => {
            const items = this.images();
            const at = this.position();

            if (!this.visible() || !isPlatformBrowser(this.platformId)) return;

            for (const neighbour of [items[at - 1], items[at + 1]]) {
                if (neighbour) new Image().src = neighbour.src;
            }
        });
        effect(() => {
            this.position();

            if (!this.visible()) return;

            // The thumbnail of the shown image stays in view.
            afterNextRender(() => this.el.nativeElement.querySelector('[aria-current="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' }), { injector: this.injector });
        });
    }

    onAfterViewChecked() {
        this.bind.setAttrs(this.ptms(['host', 'root']));
    }

    onDestroy() {
        if (this.visible() && isPlatformBrowser(this.platformId)) unblockBodyScroll();
    }

    /** Opens the viewer, optionally at one image.
     * @group Method
     */
    open(index = this.index()) {
        this.index.set(index);
        this.visible.set(true);
    }

    /** Closes the viewer.
     * @group Method
     */
    close() {
        this.visible.set(false);
    }

    /** Shows the next image.
     * @group Method
     */
    next() {
        this.go(this.position() + 1);
    }

    /** Shows the previous image.
     * @group Method
     */
    previous() {
        this.go(this.position() - 1);
    }

    /** Shows one image by its position.
     * @group Method
     */
    go(target: number) {
        const total = this.count();

        if (total < 2) return;

        const next = this.loop() ? (target + total) % total : target;

        if (next >= 0 && next < total && next !== this.position()) this.index.set(next);
    }

    /** Back to the fitted view: no zoom, no pan, no rotation and no flip.
     * @group Method
     */
    reset() {
        this.zoom.set(1);
        this.panX.set(0);
        this.panY.set(0);
        this.rotation.set(0);
        this.flipX.set(false);
        this.flipY.set(false);
        this.measure();
    }

    /** Rotates the image by a multiple of 90 degrees.
     * @group Method
     */
    rotate(degrees: number) {
        this.rotation.update((value) => value + degrees);
        this.measure();
        this.limit();
    }

    zoomBy(delta: number) {
        this.zoomTo(this.zoom() + delta);
    }

    onCancel(event: Event) {
        event.preventDefault();
        this.close();
    }

    onLoad() {
        this.loaded.set(true);
        this.failed.set(false);
        this.measure();
    }

    onError() {
        this.failed.set(true);
        this.loaded.set(false);
    }

    onKeydown(event: KeyboardEvent) {
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        const key = event.key;
        const handled = (action: () => void) => {
            event.preventDefault();
            action();
        };

        if (key === 'ArrowLeft') handled(() => this.previous());
        else if (key === 'ArrowRight') handled(() => this.next());
        else if (key === 'Home') handled(() => this.go(0));
        else if (key === 'End') handled(() => this.go(this.count() - 1));
        else if (key === '+' || key === '=') handled(() => this.zoomBy(this.zoomStep()));
        else if (key === '-' || key === '_') handled(() => this.zoomBy(-this.zoomStep()));
        else if (key === '0') handled(() => this.reset());
        else if (key === 'r') handled(() => this.rotate(90));
        else if (key === 'R') handled(() => this.rotate(-90));
    }

    onWheel(event: WheelEvent) {
        event.preventDefault();

        const factor = Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.05 : 0.0015));

        this.zoomTo(this.zoom() * factor, event.clientX, event.clientY);
    }

    onDoubleClick(event: MouseEvent) {
        if (this.zoom() > 1) this.reset();
        else this.zoomTo(Math.min(this.maxZoom(), 2.5), event.clientX, event.clientY);
    }

    onPointerDown(event: PointerEvent) {
        if (event.pointerType === 'mouse' && event.button !== 0) return;

        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        this.capture(event, true);

        if (this.pointers.size === 1) {
            this.travelled = 0;
            this.downOnStage = event.target === event.currentTarget;
        }

        if (this.pointers.size === 2) {
            this.pinch = { distance: this.pinchDistance(), zoom: this.zoom() };
            this.travelled = DRAG_THRESHOLD + 1;
        }
    }

    onPointerMove(event: PointerEvent) {
        const previous = this.pointers.get(event.pointerId);

        if (!previous) return;

        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (this.pointers.size === 2 && this.pinch) {
            const [a, b] = [...this.pointers.values()];

            this.zoomTo(this.pinch.zoom * (this.pinchDistance() / this.pinch.distance), (a.x + b.x) / 2, (a.y + b.y) / 2);

            return;
        }

        const dx = event.clientX - previous.x;
        const dy = event.clientY - previous.y;

        this.travelled += Math.abs(dx) + Math.abs(dy);

        if (this.travelled > DRAG_THRESHOLD) {
            this.dragging.set(true);
            this.panX.update((value) => value + dx);
            this.panY.update((value) => value + dy);
            this.limit();
        }
    }

    onPointerUp(event: PointerEvent) {
        const wasClick = this.travelled <= DRAG_THRESHOLD && this.pointers.size === 1;

        this.pointers.delete(event.pointerId);
        this.capture(event, false);

        if (this.pointers.size < 2) this.pinch = undefined;

        if (this.pointers.size === 0) {
            this.dragging.set(false);

            if (wasClick && this.closeOnBackdrop() && this.downOnStage) this.close();
        }
    }

    /** Capture can fail for a pointer the browser already dropped, which must not break the gesture. */
    private capture(event: PointerEvent, on: boolean) {
        const target = event.currentTarget as HTMLElement;

        try {
            if (on) target.setPointerCapture?.(event.pointerId);
            else target.releasePointerCapture?.(event.pointerId);
        } catch {
            /* the pointer is already gone */
        }
    }

    /** Size of the image once it fits the stage, which changes with the turn of the image. */
    measure() {
        const image = this.image()?.nativeElement;
        const stage = this.stage()?.nativeElement;

        if (!image || !stage || !image.clientWidth) return;

        const sideways = Math.abs(this.rotation() / 90) % 2 === 1;

        this.fit.set(sideways ? Math.min(1, stage.clientWidth / image.clientHeight, stage.clientHeight / image.clientWidth) : 1);
    }

    private zoomTo(value: number, clientX?: number, clientY?: number) {
        const next = clamp(value, this.minZoom(), this.maxZoom());
        const current = this.zoom();
        const stage = this.stage()?.nativeElement;

        if (next === current) return;

        if (stage && clientX !== undefined && clientY !== undefined) {
            // The point under the cursor stays under the cursor.
            const box = stage.getBoundingClientRect();
            const px = clientX - (box.left + box.width / 2);
            const py = clientY - (box.top + box.height / 2);
            const ratio = next / current;

            this.panX.set(px - (px - this.panX()) * ratio);
            this.panY.set(py - (py - this.panY()) * ratio);
        }

        this.zoom.set(next);
        this.limit();
    }

    /** Keeps the image from being dragged out of sight. */
    private limit() {
        const image = this.image()?.nativeElement;
        const stage = this.stage()?.nativeElement;

        if (!image || !stage) return;

        const sideways = Math.abs(this.rotation() / 90) % 2 === 1;
        const scale = this.fit() * this.zoom();
        const width = (sideways ? image.clientHeight : image.clientWidth) * scale;
        const height = (sideways ? image.clientWidth : image.clientHeight) * scale;
        const maxX = Math.max(0, (width - stage.clientWidth) / 2);
        const maxY = Math.max(0, (height - stage.clientHeight) / 2);

        this.panX.update((value) => clamp(value, -maxX, maxX));
        this.panY.update((value) => clamp(value, -maxY, maxY));
    }

    private pinchDistance() {
        const [a, b] = [...this.pointers.values()];

        return Math.hypot(a.x - b.x, a.y - b.y) || 1;
    }
}

@NgModule({ imports: [ImageViewer], exports: [ImageViewer] })
export class ImageViewerModule {}
