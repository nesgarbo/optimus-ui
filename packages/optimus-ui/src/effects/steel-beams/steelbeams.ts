import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useFx } from '@openng/optimus-ui/effects/core';
import { STEEL_BEAMS_SHADER } from './steel-beams.shader';
import type { SteelBeamsPassThrough } from '@openng/optimus-ui/types/steel-beams';
import { SteelBeamsStyle } from './style/steelbeamsstyle';

const STEEL_BEAMS_INSTANCE = new InjectionToken<SteelBeams>('STEEL_BEAMS_INSTANCE');

/** Used only when no stylesheet defines the tokens (unstyled mode). */
const FALLBACK: Rgb = [1, 1, 1];

/**
 * Dark steel-like beams with a moving highlight, drawn with one WebGL2 fragment shader.
 * Project content inside it; it renders above the effect.
 * @group Components
 */
@Component({
    selector: 'p-steel-beams',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [SteelBeamsStyle, { provide: STEEL_BEAMS_INSTANCE, useExisting: SteelBeams }, { provide: PARENT_INSTANCE, useExisting: SteelBeams }]
})
export class SteelBeams extends BaseComponent<SteelBeamsPassThrough> {
    componentName = 'SteelBeams';

    $pcSteelBeams: SteelBeams | undefined = inject(STEEL_BEAMS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(SteelBeamsStyle);

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    /**
     * Width of one beam in scene units (the view is about 10.7 units tall).
     * @group Props
     */
    readonly beamWidth = input(3);
    /**
     * Length of the beams in scene units.
     * @group Props
     */
    readonly beamHeight = input(20);
    /**
     * Number of beams side by side.
     * @group Props
     */
    readonly beamNumber = input(6);
    /**
     * Color of the highlight, any CSS color. Defaults to the `--p-steel-beams-light-color` design token.
     * @group Props
     */
    readonly lightColor = input<string | undefined>(undefined);
    /**
     * Animation speed multiplier.
     * @group Props
     */
    readonly speed = input(1);
    /**
     * Film grain strength.
     * @group Props
     */
    readonly noiseIntensity = input(1.75);
    /**
     * Ripple frequency along the beams.
     * @group Props
     */
    readonly scale = input(0.2);
    /**
     * Rotation of the beams in degrees.
     * @group Props
     */
    readonly rotation = input(45);
    /**
     * Render scale, 0.25 to 1. Lower costs less GPU.
     * @group Props
     */
    readonly quality = input(1);

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        STEEL_BEAMS_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 1.5 }),
        () => undefined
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
            const light = this.lightColor();
            if (!sc) return;
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            sc.set('uLight', resolveCssColor(host, light || style.getPropertyValue('--steel-beams-light-color'), FALLBACK));
            sc.set('uBeamWidth', Math.max(0.1, this.beamWidth()));
            sc.set('uBeamHeight', this.beamHeight());
            sc.set('uBeamCount', Math.max(1, Math.round(this.beamNumber())));
            sc.set('uNoise', this.noiseIntensity());
            sc.set('uScale', this.scale());
            sc.set('uRotation', (this.rotation() * Math.PI) / 180);
            sc.setSpeed(this.speed());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
