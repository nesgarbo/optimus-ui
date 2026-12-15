import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    Directive,
    inject,
    input,
    NgZone,
    signal,
    TemplateRef,
    viewChildren,
    ViewEncapsulation,
    afterNextRender,
    contentChildren,
    ElementRef,
    InjectionToken
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { MarqueePassThrough } from '@openng/optimus-ui/types/marquee';
import { dragToTime } from './marquee-logic';
import { MarqueeStyle } from './style/marqueestyle';

const MARQUEE_INSTANCE = new InjectionToken<Marquee>('MARQUEE_INSTANCE');

/** Marks an `ng-template` as one marquee item. */
@Directive({ selector: 'ng-template[pMarqueeItem]', standalone: true })
export class MarqueeItem {
    readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Infinite scrolling strip driven by the Web Animations API (no per-frame JS).
 * Pauses on hover, off screen and with prefers-reduced-motion; can be dragged.
 * @group Components
 */
@Component({
    selector: 'p-marquee',
    standalone: true,
    imports: [NgTemplateOutlet, BindModule],
    template: `
        <div [class]="cx('track')" [pBind]="ptm('track')">
            @for (g of groups; track g) {
                <div #group [class]="cx('group')" [pBind]="ptm('group')" [attr.aria-hidden]="g > 0 ? 'true' : null">
                    @for (c of copyList(); track c) {
                        @for (item of items(); track $index) {
                            <ng-container *ngTemplateOutlet="item.template" />
                        }
                    }
                </div>
            }
        </div>
    `,
    host: {
        '[class]': "cx('root')",
        '[style.--marquee-gap]': 'gap()',
        '[attr.role]': 'ariaLabel() ? "region" : null',
        '[attr.aria-label]': 'ariaLabel()',
        '(pointerenter)': 'hover.set(true)',
        '(pointerleave)': 'hover.set(false)',
        '(pointerdown)': 'onDown($event)',
        '(pointermove)': 'onMove($event)',
        '(pointerup)': 'onUp($event)',
        '(pointercancel)': 'onUp($event)'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [MarqueeStyle, { provide: MARQUEE_INSTANCE, useExisting: Marquee }, { provide: PARENT_INSTANCE, useExisting: Marquee }]
})
export class Marquee extends BaseComponent<MarqueePassThrough> {
    componentName = 'Marquee';

    $pcMarquee: Marquee | undefined = inject(MARQUEE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(MarqueeStyle);

    /**
     * Seconds for one full loop.
     * @group Props
     */
    readonly duration = input(30);
    /**
     * Gap between items, any CSS length. Defaults to the `--p-marquee-gap` design token.
     * @group Props
     */
    readonly gap = input<string | undefined>(undefined);
    /**
     * Run the loop backwards.
     * @group Props
     */
    readonly reverse = input(false);
    /**
     * Scroll vertically instead of horizontally.
     * @group Props
     */
    readonly vertical = input(false);
    /**
     * Pause while the pointer is over the marquee.
     * @group Props
     */
    readonly pauseOnHover = input(true);
    /**
     * Let the user drag the strip.
     * @group Props
     */
    readonly draggable = input(false);
    /**
     * Fade the edges out.
     * @group Props
     */
    readonly fade = input(false);
    /**
     * How many times the items repeat inside one group, to fill wide containers.
     * @group Props
     */
    readonly repeat = input(1);
    /**
     * Accessible name. When set the strip is exposed as a labelled region.
     * @group Props
     */
    readonly ariaLabel = input<string | null>(null);

    protected readonly items = contentChildren(MarqueeItem);
    protected readonly groups = [0, 1];
    protected readonly copyList = computed(() => Array.from({ length: Math.max(1, this.repeat()) }, (_, i) => i));
    protected readonly hover = signal(false);
    private readonly inView = signal(true);
    private readonly dragging = signal(false);
    private readonly groupEls = viewChildren<ElementRef<HTMLElement>>('group');
    private readonly zone = inject(NgZone);
    private anims: Animation[] = [];
    private drag?: { start: number; time: number; id: number };

    private get host(): HTMLElement {
        return this.el.nativeElement;
    }

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            const io = new IntersectionObserver(([e]) => this.inView.set(e.isIntersecting));
            io.observe(this.host);
            destroyRef.onDestroy(() => io.disconnect());
        });
        // (Re)build the animations whenever the layout inputs change.
        afterRenderEffect((onCleanup) => {
            const els = this.groupEls();
            this.items();
            this.repeat();
            const axis = this.vertical() ? 'Y' : 'X';
            const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (reduce || !els.length || typeof els[0].nativeElement.animate !== 'function') return;
            this.zone.runOutsideAngular(() => {
                this.anims = els.map((el) =>
                    el.nativeElement.animate([{ transform: `translate${axis}(0)` }, { transform: `translate${axis}(calc(-100% - var(--marquee-gap)))` }], {
                        duration: Math.max(1, this.duration()) * 1000,
                        iterations: Infinity,
                        direction: this.reverse() ? 'reverse' : 'normal',
                        easing: 'linear'
                    })
                );
            });
            onCleanup(() => {
                this.anims.forEach((a) => a.cancel());
                this.anims = [];
            });
        });
        // Pause/play without rebuilding.
        afterRenderEffect(() => {
            const paused = (this.hover() && this.pauseOnHover()) || !this.inView() || this.dragging();
            this.anims.forEach((a) => (paused ? a.pause() : a.play()));
        });
    }

    protected onDown(e: PointerEvent): void {
        if (!this.draggable() || !this.anims.length || e.button > 0) return;
        const first = this.anims[0];
        this.drag = { start: this.vertical() ? e.clientY : e.clientX, time: Number(first.currentTime ?? 0), id: e.pointerId };
        this.host.setPointerCapture(e.pointerId);
        this.dragging.set(true);
    }

    protected onMove(e: PointerEvent): void {
        if (!this.drag || e.pointerId !== this.drag.id) return;
        const el = this.groupEls()[0].nativeElement;
        const size = (this.vertical() ? el.offsetHeight : el.offsetWidth) + (parseFloat(getComputedStyle(el.parentElement!).gap) || 0);
        const delta = (this.vertical() ? e.clientY : e.clientX) - this.drag.start;
        const time = dragToTime(this.drag.time, delta, size, Math.max(1, this.duration()) * 1000, this.reverse());
        this.anims.forEach((a) => (a.currentTime = time));
    }

    protected onUp(e: PointerEvent): void {
        if (!this.drag || e.pointerId !== this.drag.id) return;
        this.drag = undefined;
        if (this.host.hasPointerCapture(e.pointerId)) this.host.releasePointerCapture(e.pointerId);
        this.dragging.set(false);
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
