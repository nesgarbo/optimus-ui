import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, InjectionToken, input, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useFx } from '@openng/optimus-ui/effects/core';
import { DARK_VEIL_SHADER } from './dark-veil.shader';
import type { DarkVeilPassThrough } from '@openng/optimus-ui/types/dark-veil';
import { DarkVeilStyle } from './style/darkveilstyle';

const DARK_VEIL_INSTANCE = new InjectionToken<DarkVeil>('DARK_VEIL_INSTANCE');

/**
 * Dark, slowly morphing veil. A small neural pattern network evaluated in one fragment shader (WebGPU, WebGL2 fallback).
 * Project content inside it; it renders above the effect.
 * @group Components
 */
@Component({
    selector: 'p-dark-veil',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DarkVeilStyle, { provide: DARK_VEIL_INSTANCE, useExisting: DarkVeil }, { provide: PARENT_INSTANCE, useExisting: DarkVeil }]
})
export class DarkVeil extends BaseComponent<DarkVeilPassThrough> {
    componentName = 'DarkVeil';

    $pcDarkVeil: DarkVeil | undefined = inject(DARK_VEIL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(DarkVeilStyle);

    /**
     * Hue rotation in degrees.
     * @group Props
     */
    readonly hueShift = input(0);
    /**
     * Grain strength.
     * @group Props
     */
    readonly noiseIntensity = input(0);
    /**
     * Scanline strength.
     * @group Props
     */
    readonly scanlineIntensity = input(0);
    /**
     * Animation speed.
     * @group Props
     */
    readonly speed = input(1);
    /**
     * Scanline frequency.
     * @group Props
     */
    readonly scanlineFrequency = input(0);
    /**
     * Warp amount.
     * @group Props
     */
    readonly warpAmount = input(0);
    /**
     * Render scale, 0.25 to 1. Lower costs less GPU.
     * @group Props
     */
    readonly resolutionScale = input(0.75);

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        DARK_VEIL_SHADER,
        () => ({ scale: this.resolutionScale(), maxPixelRatio: 1.5 }),
        () => undefined
    );

    constructor() {
        super();
        effect(() => {
            const sc = this.sc();
            if (!sc) return;
            sc.set('uHueShift', this.hueShift());
            sc.set('uNoise', this.noiseIntensity());
            sc.set('uScan', this.scanlineIntensity());
            sc.set('uScanFreq', this.scanlineFrequency());
            sc.set('uWarp', this.warpAmount());
            sc.setSpeed(this.speed());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
