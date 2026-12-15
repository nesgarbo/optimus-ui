import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, InjectionToken, input, signal, ViewEncapsulation, viewChild } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { ScrollbarPassThrough } from '@openng/optimus-ui/types/scrollbar';
import { scrollFromThumb, thumbMetrics } from './scrollbar-logic';
import { ScrollbarStyle } from './style/scrollbarstyle';

const SCROLLBAR_INSTANCE = new InjectionToken<Scrollbar>('SCROLLBAR_INSTANCE');

/**
 * Scroll container with a custom overlay scrollbar. The native scroller keeps doing the work
 * (keyboard, wheel, touch, find in page); the thumb is a pointer-draggable view of it.
 * Give the component a height.
 * @group Components
 */
@Component({
    selector: 'p-scrollbar',
    standalone: true,
    imports: [BindModule],
    template: `
        <div #viewport [class]="cx('viewport')" [pBind]="ptm('viewport')" tabindex="0" [attr.aria-label]="ariaLabel()" (scroll)="update(true)">
            <div #content [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>
        </div>
        @if (thumb().visible) {
            <div [class]="cx('track')" [pBind]="ptm('track')" (pointerdown)="onTrackDown($event)" aria-hidden="true">
                <div [class]="cx('thumb')" [pBind]="ptm('thumb')" [style.height.px]="horizontal() ? null : thumb().size" [style.width.px]="horizontal() ? thumb().size : null" [style.transform]="transform()" (pointerdown)="onThumbDown($event)"></div>
            </div>
        }
    `,
    host: { '[class]': "cx('root')", '(pointerenter)': 'hover.set(true)', '(pointerleave)': 'hover.set(false)' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [ScrollbarStyle, { provide: SCROLLBAR_INSTANCE, useExisting: Scrollbar }, { provide: PARENT_INSTANCE, useExisting: Scrollbar }]
})
export class Scrollbar extends BaseComponent<ScrollbarPassThrough> {
    componentName = 'Scrollbar';

    $pcScrollbar: Scrollbar | undefined = inject(SCROLLBAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(ScrollbarStyle);

    /**
     * Show the thumb only while hovering or scrolling.
     * @group Props
     */
    readonly autoHide = input(false);
    /**
     * Scroll horizontally instead of vertically.
     * @group Props
     */
    readonly orientation = input<'vertical' | 'horizontal'>('vertical');
    /**
     * Smallest thumb length in px.
     * @group Props
     */
    readonly minThumb = input(24);
    /**
     * Accessible name of the scroll region.
     * @group Props
     */
    readonly ariaLabel = input<string | null>(null);

    protected readonly horizontal = computed(() => this.orientation() === 'horizontal');
    protected readonly hover = signal(false);
    protected readonly scrolling = signal(false);
    protected readonly dragging = signal(false);
    protected readonly shown = computed(() => this.hover() || this.scrolling());
    protected readonly thumb = signal({ size: 0, offset: 0, visible: false });
    protected readonly transform = computed(() => (this.horizontal() ? `translateX(${this.thumb().offset}px)` : `translateY(${this.thumb().offset}px)`));

    private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
    private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
    private hideTimer?: ReturnType<typeof setTimeout>;
    private grab?: { pointer: number; scroll: number; id: number };

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            const ro = new ResizeObserver(() => this.update(false));
            ro.observe(this.viewport().nativeElement);
            ro.observe(this.content().nativeElement);
            this.update(false);
            destroyRef.onDestroy(() => {
                ro.disconnect();
                clearTimeout(this.hideTimer);
            });
        });
    }

    protected update(fromScroll: boolean): void {
        const v = this.viewport().nativeElement;
        const h = this.horizontal();
        const client = h ? v.clientWidth : v.clientHeight;
        this.thumb.set(thumbMetrics(client, h ? v.scrollWidth : v.scrollHeight, h ? v.scrollLeft : v.scrollTop, client - 4, this.minThumb()));
        if (fromScroll) {
            this.scrolling.set(true);
            clearTimeout(this.hideTimer);
            this.hideTimer = setTimeout(() => this.scrolling.set(false), 800);
        }
    }

    protected onThumbDown(e: PointerEvent): void {
        e.preventDefault();
        e.stopPropagation();
        const v = this.viewport().nativeElement;
        const h = this.horizontal();
        this.grab = { pointer: h ? e.clientX : e.clientY, scroll: h ? v.scrollLeft : v.scrollTop, id: e.pointerId };
        const thumb = e.currentTarget as HTMLElement;
        thumb.setPointerCapture(e.pointerId);
        this.dragging.set(true);
        const move = (ev: PointerEvent) => {
            if (!this.grab) return;
            const client = h ? v.clientWidth : v.clientHeight;
            const scrollSize = h ? v.scrollWidth : v.scrollHeight;
            const track = client - 4;
            const t = this.thumb();
            const delta = (h ? ev.clientX : ev.clientY) - this.grab.pointer;
            const startOffset = (this.grab.scroll / (scrollSize - client)) * (track - t.size);
            const pos = scrollFromThumb(startOffset + delta, t.size, track, client, scrollSize);
            if (h) v.scrollLeft = pos;
            else v.scrollTop = pos;
        };
        const up = () => {
            this.grab = undefined;
            this.dragging.set(false);
            thumb.removeEventListener('pointermove', move);
            thumb.removeEventListener('pointerup', up);
            thumb.removeEventListener('pointercancel', up);
        };
        thumb.addEventListener('pointermove', move);
        thumb.addEventListener('pointerup', up);
        thumb.addEventListener('pointercancel', up);
    }

    protected onTrackDown(e: PointerEvent): void {
        if (e.target !== e.currentTarget) return;
        const v = this.viewport().nativeElement;
        const h = this.horizontal();
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const at = h ? e.clientX - rect.left : e.clientY - rect.top;
        const client = h ? v.clientWidth : v.clientHeight;
        const t = this.thumb();
        const pos = scrollFromThumb(at - t.size / 2, t.size, client - 4, client, h ? v.scrollWidth : v.scrollHeight);
        v.scrollTo(h ? { left: pos, behavior: 'smooth' } : { top: pos, behavior: 'smooth' });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
