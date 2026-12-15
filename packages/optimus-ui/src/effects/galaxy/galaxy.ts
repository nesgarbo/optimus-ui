import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, InjectionToken, input, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useFx } from '@openng/optimus-ui/effects/core';
import { GALAXY_SHADER } from './galaxy.shader';
import type { GalaxyPassThrough } from '@openng/optimus-ui/types/galaxy';
import { GalaxyStyle } from './style/galaxystyle';

const GALAXY_INSTANCE = new InjectionToken<Galaxy>('GALAXY_INSTANCE');

/**
 * Procedural galaxy of twinkling stars drawn with one fragment shader (WebGPU, WebGL2 fallback).
 * Stars can be pushed away by the pointer.
 * @group Components
 */
@Component({
    selector: 'p-galaxy',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [GalaxyStyle, { provide: GALAXY_INSTANCE, useExisting: Galaxy }, { provide: PARENT_INSTANCE, useExisting: Galaxy }]
})
export class Galaxy extends BaseComponent<GalaxyPassThrough> {
    componentName = 'Galaxy';

    $pcGalaxy: Galaxy | undefined = inject(GALAXY_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(GalaxyStyle);

    /**
     * Focal point in 0..1 coordinates.
     * @group Props
     */
    readonly focal = input<[number, number]>([0.5, 0.5]);
    /**
     * Rotation as a (cos, sin) pair.
     * @group Props
     */
    readonly rotation = input<[number, number]>([1, 0]);
    /**
     * Speed of the fly-through.
     * @group Props
     */
    readonly starSpeed = input(0.5);
    /**
     * Star density multiplier.
     * @group Props
     */
    readonly density = input(1);
    /**
     * Hue shift in degrees.
     * @group Props
     */
    readonly hueShift = input(140);
    /**
     * Freeze the animation.
     * @group Props
     */
    readonly disableAnimation = input(false);
    /**
     * Overall time multiplier.
     * @group Props
     */
    readonly speed = input(1);
    /**
     * React to the pointer.
     * @group Props
     */
    readonly mouseInteraction = input(true);
    /**
     * Star glow.
     * @group Props
     */
    readonly glowIntensity = input(0.3);
    /**
     * Star color saturation.
     * @group Props
     */
    readonly saturation = input(0);
    /**
     * Push stars away from the pointer, otherwise the field shifts with it.
     * @group Props
     */
    readonly mouseRepulsion = input(true);
    /**
     * Twinkle amount.
     * @group Props
     */
    readonly twinkleIntensity = input(0.3);
    /**
     * Auto rotation speed.
     * @group Props
     */
    readonly rotationSpeed = input(0.1);
    /**
     * Pointer repulsion strength.
     * @group Props
     */
    readonly repulsionStrength = input(2);
    /**
     * Repulse from the center instead of the pointer.
     * @group Props
     */
    readonly autoCenterRepulsion = input(0);
    /**
     * Transparent background instead of black.
     * @group Props
     */
    readonly transparent = input(true);
    /**
     * Render scale, 0.25 to 1.
     * @group Props
     */
    readonly quality = input(0.75);

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private active = 0;
    private smoothActive = 0;
    private time = 0;

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        GALAXY_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 1.5 }),
        (sc) => {
            // Set onFrame before trackPointer: trackPointer chains the previous handler.
            sc.onFrame = (dt) => {
                if (!this.disableAnimation()) this.time += dt;
                this.smoothActive += (this.active - this.smoothActive) * (1 - Math.exp(-dt / 0.3));
                sc.set('uStarSpeed', (this.time * this.starSpeed()) / 10);
                sc.set('uMouseActive', this.smoothActive);
            };
            sc.trackPointer(this.host, 0.3);
            this.host.addEventListener('pointermove', () => (this.active = this.mouseInteraction() ? 1 : 0), { passive: true });
            this.host.addEventListener('pointerleave', () => (this.active = 0), { passive: true });
        }
    );

    constructor() {
        super();
        effect(() => {
            const sc = this.sc();
            if (!sc) return;
            sc.set('uFocal', this.focal());
            sc.set('uRotation', this.rotation());
            sc.set('uDensity', this.density());
            sc.set('uHueShift', this.hueShift());
            sc.set('uSpeed', this.speed());
            sc.set('uGlow', this.glowIntensity());
            sc.set('uSaturation', this.saturation());
            sc.set('uMouseRepulsion', this.mouseRepulsion() ? 1 : 0);
            sc.set('uTwinkle', this.twinkleIntensity());
            sc.set('uRotationSpeed', this.rotationSpeed());
            sc.set('uRepulsionStrength', this.repulsionStrength());
            sc.set('uAutoCenterRepulsion', this.autoCenterRepulsion());
            sc.set('uTransparent', this.transparent() ? 1 : 0);
            sc.setSpeed(this.disableAnimation() ? 0 : 1);
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
