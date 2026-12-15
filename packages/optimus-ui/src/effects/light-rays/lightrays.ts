import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation, computed } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useFx } from '@openng/optimus-ui/effects/core';
import { LIGHT_RAYS_SHADER } from './light-rays.shader';
import { LightRaysOrigin, raysAnchor } from './anchor';
import type { LightRaysPassThrough } from '@openng/optimus-ui/types/light-rays';
import { LightRaysStyle } from './style/lightraysstyle';

const LIGHT_RAYS_INSTANCE = new InjectionToken<LightRays>('LIGHT_RAYS_INSTANCE');

/** Used only when no stylesheet defines the tokens (unstyled mode). */
const FALLBACK: Rgb = [1, 1, 1];

/**
 * Volumetric light rays drawn with one fragment shader (WebGPU, WebGL2 fallback).
 * Project content inside it; it renders above the effect.
 * @group Components
 */
@Component({
    selector: 'p-light-rays',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [LightRaysStyle, { provide: LIGHT_RAYS_INSTANCE, useExisting: LightRays }, { provide: PARENT_INSTANCE, useExisting: LightRays }]
})
export class LightRays extends BaseComponent<LightRaysPassThrough> {
    componentName = 'LightRays';

    $pcLightRays: LightRays | undefined = inject(LIGHT_RAYS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(LightRaysStyle);

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    /**
     * Where the rays start.
     * @group Props
     */
    readonly raysOrigin = input<LightRaysOrigin>('top-center');
    /**
     * Ray color, any CSS color. Defaults to the `--p-light-rays-rays-color` design token.
     * @group Props
     */
    readonly raysColor = input<string | undefined>(undefined);
    /**
     * Animation speed.
     * @group Props
     */
    readonly raysSpeed = input(1);
    /**
     * Angular spread; higher is wider.
     * @group Props
     */
    readonly lightSpread = input(1);
    /**
     * Ray length relative to the box.
     * @group Props
     */
    readonly rayLength = input(2);
    /**
     * Pulse the brightness.
     * @group Props
     */
    readonly pulsating = input(false);
    /**
     * Distance over which the rays fade.
     * @group Props
     */
    readonly fadeDistance = input(1);
    /**
     * Color saturation.
     * @group Props
     */
    readonly saturation = input(1);
    /**
     * Tilt the rays toward the pointer.
     * @group Props
     */
    readonly followMouse = input(false);
    /**
     * How much the pointer bends the rays, 0 to 1.
     * @group Props
     */
    readonly mouseInfluence = input(0.1);
    /**
     * Grain amount.
     * @group Props
     */
    readonly noiseAmount = input(0);
    /**
     * Wobble of the rays.
     * @group Props
     */
    readonly distortion = input(0);
    /**
     * Render scale, 0.25 to 1.
     * @group Props
     */
    readonly quality = input(0.75);

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly placement = computed(() => raysAnchor(this.raysOrigin()));

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        LIGHT_RAYS_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 1.5 }),
        (sc) => sc.trackPointer(this.host, 0.15)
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
            const color = this.raysColor();
            if (!sc) return;
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            const { anchor, dir } = this.placement();
            sc.set('uAnchor', anchor);
            sc.set('uDir', dir);
            sc.set('uColor', resolveCssColor(host, color || style.getPropertyValue('--light-rays-rays-color'), FALLBACK));
            sc.set('uSpeed', this.raysSpeed());
            sc.set('uSpread', this.lightSpread());
            sc.set('uLength', this.rayLength());
            sc.set('uPulsating', this.pulsating() ? 1 : 0);
            sc.set('uFade', this.fadeDistance());
            sc.set('uSaturation', this.saturation());
            sc.set('uMouseInfluence', this.followMouse() ? this.mouseInfluence() : 0);
            sc.set('uNoise', this.noiseAmount());
            sc.set('uDistortion', this.distortion());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
