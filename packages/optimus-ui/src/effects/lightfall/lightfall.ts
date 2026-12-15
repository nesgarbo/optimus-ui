import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useFx } from '@openng/optimus-ui/effects/core';
import { LIGHTFALL_SHADER } from './lightfall.shader';
import type { LightfallPassThrough } from '@openng/optimus-ui/types/lightfall';
import { LightfallStyle } from './style/lightfallstyle';

const LIGHTFALL_INSTANCE = new InjectionToken<Lightfall>('LIGHTFALL_INSTANCE');

/** Used only when no stylesheet defines the tokens (unstyled mode). */
const FALLBACK: Rgb = [0.76, 0.47, 1];

/**
 * Volumetric light beam with fog and traveling wisps, drawn by one fragment shader (WebGPU, WebGL2 fallback).
 * Pointer tilts the fog. Pauses off screen and in hidden tabs, draws a single frame for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-lightfall',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas><ng-content />`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [LightfallStyle, { provide: LIGHTFALL_INSTANCE, useExisting: Lightfall }, { provide: PARENT_INSTANCE, useExisting: Lightfall }]
})
export class Lightfall extends BaseComponent<LightfallPassThrough> {
    componentName = 'Lightfall';

    $pcLightfall: Lightfall | undefined = inject(LIGHTFALL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(LightfallStyle);

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    /**
     * Beam color, any CSS color. Defaults to the `--p-lightfall-beam-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Density of the wisps, 0 to 2.
     * @group Props
     */
    readonly wispDensity = input(1);
    /**
     * Pointer smoothing time in seconds. 0 follows instantly.
     * @group Props
     */
    readonly mouseSmoothTime = input(0);
    /**
     * How much the pointer tilts the fog.
     * @group Props
     */
    readonly mouseTiltStrength = input(0.01);
    /**
     * Horizontal beam offset as a fraction of the width.
     * @group Props
     */
    readonly horizontalBeamOffset = input(0.1);
    /**
     * Vertical beam offset as a fraction of the height.
     * @group Props
     */
    readonly verticalBeamOffset = input(0);
    /**
     * Speed of the beam flow.
     * @group Props
     */
    readonly flowSpeed = input(0.35);
    /**
     * Length factor of the beam along the vertical axis.
     * @group Props
     */
    readonly verticalSizing = input(2);
    /**
     * Length factor of the beam along the horizontal axis.
     * @group Props
     */
    readonly horizontalSizing = input(0.5);
    /**
     * Brightness of the fog.
     * @group Props
     */
    readonly fogIntensity = input(0.45);
    /**
     * Scale of the fog pattern.
     * @group Props
     */
    readonly fogScale = input(0.3);
    /**
     * Speed of the traveling wisps.
     * @group Props
     */
    readonly wispSpeed = input(15);
    /**
     * Brightness of the wisps.
     * @group Props
     */
    readonly wispIntensity = input(5);
    /**
     * How strongly the flow bends the fog.
     * @group Props
     */
    readonly flowStrength = input(0.25);
    /**
     * Falloff of the beam along its length.
     * @group Props
     */
    readonly decay = input(1.1);
    /**
     * Where the falloff starts along the beam.
     * @group Props
     */
    readonly falloffStart = input(1.2);
    /**
     * Speed at which the fog falls along the beam.
     * @group Props
     */
    readonly fogFallSpeed = input(0.6);
    /**
     * Where the beam originates.
     * @group Props
     */
    readonly origin = input<'bottom' | 'top'>('bottom');
    /**
     * Render scale, 0.25 to 1. Lower costs less GPU.
     * @group Props
     */
    readonly quality = input(0.75);

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        LIGHTFALL_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 1.5 }),
        (sc) => sc.trackPointer(this.canvas().nativeElement.parentElement ?? undefined, this.mouseSmoothTime())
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
            const color = this.color();
            if (!sc) return;
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            sc.set('uColor', resolveCssColor(host, color || style.getPropertyValue('--lightfall-beam-color'), FALLBACK));
            sc.set('uWispDensity', this.wispDensity());
            sc.set('uTilt', this.mouseTiltStrength());
            sc.set('uBeamXFrac', this.horizontalBeamOffset());
            sc.set('uBeamYFrac', this.verticalBeamOffset());
            sc.set('uFlowSpeed', this.flowSpeed());
            sc.set('uVLenFactor', this.verticalSizing());
            sc.set('uHLenFactor', this.horizontalSizing());
            sc.set('uFogIntensity', this.fogIntensity());
            sc.set('uFogScale', this.fogScale());
            sc.set('uWSpeed', this.wispSpeed());
            sc.set('uWIntensity', this.wispIntensity());
            sc.set('uFlowStrength', this.flowStrength());
            sc.set('uDecay', this.decay());
            sc.set('uFalloffStart', this.falloffStart());
            sc.set('uFogFallSpeed', this.fogFallSpeed());
            sc.set('uFlip', this.origin() === 'top' ? 1 : 0);
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
