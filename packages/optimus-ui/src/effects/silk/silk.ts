import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useFx } from '@openng/optimus-ui/effects/core';
import { SILK_SHADER } from './silk.shader';
import type { SilkPassThrough } from '@openng/optimus-ui/types/silk';
import { SilkStyle } from './style/silkstyle';

const SILK_INSTANCE = new InjectionToken<Silk>('SILK_INSTANCE');

/** Used only when no stylesheet defines the tokens (unstyled mode). */
const FALLBACK: Rgb = [0.48, 0.45, 0.51];

/**
 * Flowing silk fabric background drawn with one fragment shader (WebGPU, WebGL2 fallback).
 * Project content inside it; it renders above the effect.
 * @group Components
 */
@Component({
    selector: 'p-silk',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [SilkStyle, { provide: SILK_INSTANCE, useExisting: Silk }, { provide: PARENT_INSTANCE, useExisting: Silk }]
})
export class Silk extends BaseComponent<SilkPassThrough> {
    componentName = 'Silk';

    $pcSilk: Silk | undefined = inject(SILK_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(SilkStyle);

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    /**
     * Animation speed.
     * @group Props
     */
    readonly speed = input(0.1);
    /**
     * Pattern scale.
     * @group Props
     */
    readonly scale = input(1);
    /**
     * Silk color, any CSS color. Defaults to the `--p-silk-fabric-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Film grain strength.
     * @group Props
     */
    readonly noiseIntensity = input(1.5);
    /**
     * Pattern rotation in radians.
     * @group Props
     */
    readonly rotation = input(0);
    /**
     * Render scale, 0.25 to 1. Lower costs less GPU.
     * @group Props
     */
    readonly quality = input(1);

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        SILK_SHADER,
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
            const color = this.color();
            if (!sc) return;
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            sc.set('uColor', resolveCssColor(host, color || style.getPropertyValue('--silk-fabric-color'), FALLBACK));
            sc.set('uSpeed', this.speed());
            sc.set('uScale', this.scale());
            sc.set('uRotation', this.rotation());
            sc.set('uNoise', this.noiseIntensity());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
