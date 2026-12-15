import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, InjectionToken, signal, viewChild, ViewEncapsulation, afterNextRender } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useFx } from '@openng/optimus-ui/effects/core';
import type { AuroraColors, AuroraPassThrough } from '@openng/optimus-ui/types/aurora';
import { AURORA_SHADER } from './aurora.shader';
import { AuroraStyle } from './style/aurorastyle';

const AURORA_INSTANCE = new InjectionToken<Aurora>('AURORA_INSTANCE');

/** Used only when no stylesheet defines the tokens (unstyled mode): blue, cyan, purple. */
const FALLBACK: [Rgb, Rgb, Rgb] = [
    [0.23, 0.51, 0.96],
    [0.13, 0.83, 0.93],
    [0.66, 0.33, 0.97]
];

/**
 * Animated aurora background drawn with one fragment shader (WebGPU, WebGL2 fallback).
 * Project content inside it; it renders above the effect.
 * @group Components
 */
@Component({
    selector: 'p-aurora',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [AuroraStyle, { provide: AURORA_INSTANCE, useExisting: Aurora }, { provide: PARENT_INSTANCE, useExisting: Aurora }]
})
export class Aurora extends BaseComponent<AuroraPassThrough> {
    componentName = 'Aurora';

    $pcAurora: Aurora | undefined = inject(AURORA_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(AuroraStyle);

    /**
     * Three gradient colors, any CSS color (`#3b82f6`, `hsl()`, `var(--p-primary-color)`).
     * Defaults to the `--p-aurora-bands-first|second|third` design tokens.
     * @group Props
     */
    readonly colors = input<AuroraColors | undefined>(undefined);
    /**
     * Opacity of the effect, 0 to 1.
     * @group Props
     */
    readonly intensity = input(0.85);
    /**
     * Animation speed multiplier.
     * @group Props
     */
    readonly speed = input(1);
    /**
     * Render scale, 0.25 to 1. Lower costs less GPU.
     * @group Props
     */
    readonly quality = input(0.75);

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        AURORA_SHADER,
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
            const colors = this.colors();
            if (!sc) return;
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            const [a, b, c] = [1, 2, 3].map((n, i) => resolveCssColor(host, colors?.[i] || style.getPropertyValue(`--aurora-color-${n}`), FALLBACK[i]));
            sc.set('uColorA', a);
            sc.set('uColorB', b);
            sc.set('uColorC', c);
            sc.set('uIntensity', this.intensity());
            sc.setSpeed(this.speed());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
