import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, untracked, viewChild, ViewEncapsulation, InjectionToken } from '@angular/core';
import { createLoop, prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { FuzzyTextPassThrough } from '@openng/optimus-ui/types/fuzzy-text';
import { FuzzyTextStyle } from './style/fuzzytextstyle';

const FUZZY_TEXT_INSTANCE = new InjectionToken<FuzzyText>('FUZZY_TEXT_INSTANCE');

/**
 * Text drawn on a canvas and shaken row by row for a fuzzy, static-TV look. Font and color come from the surrounding CSS.
 * Pauses off screen. With reduced motion it draws clean, still text.
 * @group Components
 */
@Component({
    selector: 'p-fuzzy-text',
    standalone: true,
    imports: [BindModule],
    template: `<span [class]="cx('sr')" [pBind]="ptm('sr')">{{ text() }}</span><canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true" (mouseenter)="hovering = true" (mouseleave)="hovering = false"></canvas>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [FuzzyTextStyle, { provide: FUZZY_TEXT_INSTANCE, useExisting: FuzzyText }, { provide: PARENT_INSTANCE, useExisting: FuzzyText }]
})
export class FuzzyText extends BaseComponent<FuzzyTextPassThrough> {
    componentName = 'FuzzyText';

    $pcFuzzyText: FuzzyText | undefined = inject(FUZZY_TEXT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(FuzzyTextStyle);

    /**
     * Text to draw.
     * @group Props
     */
    readonly text = input.required<string>();
    /**
     * Fuzz strength at rest, 0 to 1.
     * @group Props
     */
    readonly baseIntensity = input(0.15);
    /**
     * Fuzz strength while hovered, 0 to 1.
     * @group Props
     */
    readonly hoverIntensity = input(0.3);
    /**
     * Maximum horizontal shift in px.
     * @group Props
     */
    readonly fuzzRange = input(30);
    /**
     * React to hover.
     * @group Props
     */
    readonly enableHover = input(true);

    protected hovering = false;
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private off?: HTMLCanvasElement;
    private w = 0;
    private h = 0;
    private dpr = 1;
    private acc = 0;
    private readonly loop = createLoop((dt) => {
        this.acc += dt;
        if (this.acc < 33) return;
        this.acc = 0;
        this.draw();
    });
    private readonly visible = useVisibility(undefined, (v) => (v && this.off && !prefersReducedMotion() ? this.loop.start() : this.loop.stop()));
    private run = 0;

    constructor() {
        super();
        inject(DestroyRef).onDestroy(() => this.loop.stop());
        // The glyphs are rasterized once with the computed color, so a theme switch (class or style on the root) has to rebuild them.
        if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
            const mo = new MutationObserver(() => void this.build(this.text(), ++this.run));
            mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
            inject(DestroyRef).onDestroy(() => mo.disconnect());
        }
        effect(() => {
            const text = this.text();
            this.fuzzRange();
            untracked(() => void this.build(text, ++this.run));
        });
        effect(() => {
            this.baseIntensity();
            this.hoverIntensity();
            this.enableHover();
            untracked(() => this.off && this.draw());
        });
    }

    private async build(text: string, run: number) {
        if (typeof document === 'undefined') return;
        await document.fonts?.ready;
        if (run !== this.run) return;
        const cs = getComputedStyle(this.el.nativeElement);
        const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const dpr = (this.dpr = Math.min(devicePixelRatio || 1, 2));
        const probe = document.createElement('canvas').getContext('2d')!;
        probe.font = font;
        const m = probe.measureText(text);
        const pad = Math.ceil(this.fuzzRange()) + 4;
        this.w = Math.ceil(m.width) + pad * 2;
        this.h = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 4;
        const off = (this.off = document.createElement('canvas'));
        off.width = this.w * dpr;
        off.height = this.h * dpr;
        const ctx = off.getContext('2d')!;
        ctx.scale(dpr, dpr);
        ctx.font = font;
        ctx.fillStyle = cs.color;
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(text, pad, m.actualBoundingBoxAscent + 2);
        const c = this.canvas().nativeElement;
        c.width = off.width;
        c.height = off.height;
        c.style.width = `${this.w}px`;
        c.style.height = `${this.h}px`;
        c.style.margin = `0 -${pad}px`;
        this.draw();
        if (this.visible() && !prefersReducedMotion()) this.loop.start();
    }

    private draw() {
        const off = this.off;
        if (!off) return;
        const c = this.canvas().nativeElement;
        const ctx = c.getContext('2d')!;
        ctx.clearRect(0, 0, c.width, c.height);
        const still = prefersReducedMotion();
        const intensity = still ? 0 : this.enableHover() && this.hovering ? this.hoverIntensity() : this.baseIntensity();
        const range = this.fuzzRange();
        const d = this.dpr;
        for (let y = 0; y < this.h; y++) {
            const dx = Math.round(intensity * (Math.random() - 0.5) * range * d);
            ctx.drawImage(off, 0, y * d, off.width, d, dx, y * d, off.width, d);
        }
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
