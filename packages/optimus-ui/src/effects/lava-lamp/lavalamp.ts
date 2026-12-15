import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useFx } from '@openng/optimus-ui/effects/core';
import { LAVA_LAMP_SHADER } from './lava-lamp.shader';
import type { LavaLampPassThrough } from '@openng/optimus-ui/types/lava-lamp';
import { LavaLampStyle } from './style/lavalampstyle';

const LAVA_LAMP_INSTANCE = new InjectionToken<LavaLamp>('LAVA_LAMP_INSTANCE');

/** Used only when no stylesheet defines the tokens (unstyled mode). */
const FALLBACK: Rgb = [1, 1, 1];

/**
 * Lava lamp of merging metaballs drawn with one fragment shader (WebGPU, WebGL2 fallback).
 * An extra ball can follow the pointer.
 * @group Components
 */
@Component({
    selector: 'p-lava-lamp',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [LavaLampStyle, { provide: LAVA_LAMP_INSTANCE, useExisting: LavaLamp }, { provide: PARENT_INSTANCE, useExisting: LavaLamp }]
})
export class LavaLamp extends BaseComponent<LavaLampPassThrough> {
    componentName = 'LavaLamp';

    $pcLavaLamp: LavaLamp | undefined = inject(LAVA_LAMP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(LavaLampStyle);

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    /**
     * Color of the balls, any CSS color. Defaults to the `--p-lava-lamp-balls-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Animation speed.
     * @group Props
     */
    readonly speed = input(0.2);
    /**
     * Let the cursor ball follow the pointer.
     * @group Props
     */
    readonly enableMouseInteraction = input(false);
    /**
     * Follow smoothing of the cursor ball, 0 to 1 per frame at 60 fps.
     * @group Props
     */
    readonly hoverSmoothness = input(0.05);
    /**
     * Size of the scene in world units; larger shrinks the balls.
     * @group Props
     */
    readonly animationSize = input(30);
    /**
     * Number of balls, up to 50.
     * @group Props
     */
    readonly ballCount = input(15);
    /**
     * How tightly the balls clump, higher spreads them.
     * @group Props
     */
    readonly clumpFactor = input(1);
    /**
     * Radius of the cursor ball.
     * @group Props
     */
    readonly cursorBallSize = input(3);
    /**
     * Color of the cursor ball, any CSS color. Defaults to the `--p-lava-lamp-cursor-color` design token.
     * @group Props
     */
    readonly cursorBallColor = input<string | undefined>(undefined);
    /**
     * Render scale, 0.25 to 1.
     * @group Props
     */
    readonly quality = input(1);

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private inside = false;
    private pointer: [number, number] = [0.5, 0.5];
    private ball: [number, number] = [0.5, 0.5];
    private clock = 0;

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        LAVA_LAMP_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 1 }),
        (sc) => {
            const el = this.host;
            el.addEventListener('pointerenter', () => (this.inside = true), { passive: true });
            el.addEventListener('pointerleave', () => (this.inside = false), { passive: true });
            el.addEventListener(
                'pointermove',
                (e) => {
                    const r = el.getBoundingClientRect();
                    this.pointer = [(e.clientX - r.left) / Math.max(1, r.width), 1 - (e.clientY - r.top) / Math.max(1, r.height)];
                },
                { passive: true }
            );
            sc.onFrame = (dt) => {
                this.clock += dt * this.speed();
                const follow = this.enableMouseInteraction() && this.inside;
                const tx = follow ? this.pointer[0] : 0.5 + Math.cos(this.clock) * 0.15;
                const ty = follow ? this.pointer[1] : 0.5 + Math.sin(this.clock) * 0.15;
                const k = 1 - Math.pow(1 - Math.min(1, this.hoverSmoothness()), dt * 60);
                this.ball = [this.ball[0] + (tx - this.ball[0]) * k, this.ball[1] + (ty - this.ball[1]) * k];
                sc.set('uMouse', this.ball);
            };
        }
    );

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            const observer = new MutationObserver(() => this.themeVersion.update((v) => v + 1));
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
            destroyRef.onDestroy(() => observer.disconnect());
        });
        effect(() => {
            const sc = this.sc();
            this.themeVersion();
            const [color, cursor] = [this.color(), this.cursorBallColor()];
            if (!sc) return;
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            sc.set('uColor', resolveCssColor(host, color || style.getPropertyValue('--lava-lamp-balls-color'), FALLBACK));
            sc.set('uCursorColor', resolveCssColor(host, cursor || style.getPropertyValue('--lava-lamp-cursor-color'), FALLBACK));
            sc.set('uSpeed', this.speed());
            sc.set('uSize', this.animationSize());
            sc.set('uBalls', Math.min(50, this.ballCount()));
            sc.set('uClump', this.clumpFactor());
            sc.set('uCursorSize', this.cursorBallSize());
            sc.set('uMouse', this.ball);
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
