import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, InjectionToken, input, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useFx } from '@openng/optimus-ui/effects/core';
import { ORB_SHADER } from './orb.shader';
import type { OrbPassThrough } from '@openng/optimus-ui/types/orb';
import { OrbStyle } from './style/orbstyle';

const ORB_INSTANCE = new InjectionToken<Orb>('ORB_INSTANCE');

/**
 * Glowing animated orb drawn with one fragment shader (WebGPU, WebGL2 fallback). Reacts to the pointer.
 * Size it with CSS; the orb fits the smaller side.
 * @group Components
 */
@Component({
    selector: 'p-orb',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [OrbStyle, { provide: ORB_INSTANCE, useExisting: Orb }, { provide: PARENT_INSTANCE, useExisting: Orb }]
})
export class Orb extends BaseComponent<OrbPassThrough> {
    componentName = 'Orb';

    $pcOrb: Orb | undefined = inject(ORB_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(OrbStyle);

    /**
     * Hue rotation in degrees.
     * @group Props
     */
    readonly hue = input(0);
    /**
     * Distortion strength while hovered.
     * @group Props
     */
    readonly hoverIntensity = input(0.2);
    /**
     * Spin the orb while hovered.
     * @group Props
     */
    readonly rotateOnHover = input(true);
    /**
     * Behave as if hovered.
     * @group Props
     */
    readonly forceHoverState = input(false);
    /**
     * Render scale, 0.25 to 1.
     * @group Props
     */
    readonly quality = input(1);

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private target = 0;
    private hover = 0;
    private rot = 0;

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        ORB_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 2 }),
        (sc) => {
            const el = this.host;
            el.addEventListener(
                'pointermove',
                (e) => {
                    const r = el.getBoundingClientRect();
                    const size = Math.min(r.width, r.height) || 1;
                    const x = ((e.clientX - r.left - r.width / 2) / size) * 2;
                    const y = ((e.clientY - r.top - r.height / 2) / size) * 2;
                    this.target = Math.hypot(x, y) < 0.8 ? 1 : 0;
                },
                { passive: true }
            );
            el.addEventListener('pointerleave', () => (this.target = 0), { passive: true });
            sc.onFrame = (dt) => {
                const eff = this.forceHoverState() ? 1 : this.target;
                this.hover += (eff - this.hover) * (1 - Math.exp(-dt * 6));
                if (this.rotateOnHover() && eff > 0.5) this.rot += dt * 0.3;
                sc.set('uHover', this.hover);
                sc.set('uRot', this.rot);
            };
        }
    );

    constructor() {
        super();
        effect(() => {
            const sc = this.sc();
            if (!sc) return;
            sc.set('uHue', this.hue());
            sc.set('uHoverIntensity', this.hoverIntensity());
            sc.set('uHover', this.forceHoverState() ? 1 : 0);
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
