import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, InjectionToken, input, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useFx } from '@openng/optimus-ui/effects/core';
import { LIGHTNING_SHADER } from './lightning.shader';
import { flashFactor } from './flash';
import type { LightningPassThrough } from '@openng/optimus-ui/types/lightning';
import { LightningStyle } from './style/lightningstyle';

const LIGHTNING_INSTANCE = new InjectionToken<Lightning>('LIGHTNING_INSTANCE');

/**
 * Animated lightning bolt drawn with one fragment shader (WebGPU, WebGL2 fallback).
 * @group Components
 */
@Component({
    selector: 'p-lightning',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [LightningStyle, { provide: LIGHTNING_INSTANCE, useExisting: Lightning }, { provide: PARENT_INSTANCE, useExisting: Lightning }]
})
export class Lightning extends BaseComponent<LightningPassThrough> {
    componentName = 'Lightning';

    $pcLightning: Lightning | undefined = inject(LIGHTNING_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(LightningStyle);

    /**
     * Bolt hue in degrees.
     * @group Props
     */
    readonly hue = input(230);
    /**
     * Horizontal offset of the bolt.
     * @group Props
     */
    readonly xOffset = input(0);
    /**
     * Animation speed.
     * @group Props
     */
    readonly speed = input(1);
    /**
     * Brightness.
     * @group Props
     */
    readonly intensity = input(1);
    /**
     * Noise scale; higher gives a more jagged bolt.
     * @group Props
     */
    readonly size = input(1);
    /**
     * When set, the bolt strikes in a loop and stays dark for this many milliseconds between strikes.
     * @group Props
     */
    readonly flashTimeOut = input<number | undefined>(undefined);
    /**
     * Fade the glow into a transparent background.
     * @group Props
     */
    readonly transparent = input(false);
    /**
     * Render scale, 0.25 to 1.
     * @group Props
     */
    readonly quality = input(0.75);

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private clock = 0;

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        LIGHTNING_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 1.5 }),
        (sc) => {
            sc.onFrame = (dt) => {
                const timeout = this.flashTimeOut();
                if (!timeout) return;
                this.clock += dt;
                sc.set('uIntensity', this.intensity() * flashFactor(this.clock, timeout));
            };
        }
    );

    constructor() {
        super();
        effect(() => {
            const sc = this.sc();
            if (!sc) return;
            const flash = this.flashTimeOut();
            sc.set('uHue', this.hue());
            sc.set('uXOffset', this.xOffset());
            sc.set('uSpeed', this.speed());
            sc.set('uSize', this.size());
            sc.set('uTransparent', this.transparent() ? 1 : 0);
            if (!flash) sc.set('uIntensity', this.intensity());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
