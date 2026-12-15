import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useFx } from '@openng/optimus-ui/effects/core';
import { FAULTY_TERMINAL_SHADER } from './faulty-terminal.shader';
import type { FaultyTerminalPassThrough } from '@openng/optimus-ui/types/faulty-terminal';
import { FaultyTerminalStyle } from './style/faultyterminalstyle';

const FAULTY_TERMINAL_INSTANCE = new InjectionToken<FaultyTerminal>('FAULTY_TERMINAL_INSTANCE');

/** Used only when no stylesheet defines the tokens (unstyled mode). */
const FALLBACK: Rgb = [0.52, 0.74, 0.49];

/**
 * Flickering green-screen terminal of procedural digits, drawn with one fragment shader (WebGPU, WebGL2 fallback).
 * Digits light up near the pointer.
 * @group Components
 */
@Component({
    selector: 'p-faulty-terminal',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [FaultyTerminalStyle, { provide: FAULTY_TERMINAL_INSTANCE, useExisting: FaultyTerminal }, { provide: PARENT_INSTANCE, useExisting: FaultyTerminal }]
})
export class FaultyTerminal extends BaseComponent<FaultyTerminalPassThrough> {
    componentName = 'FaultyTerminal';

    $pcFaultyTerminal: FaultyTerminal | undefined = inject(FAULTY_TERMINAL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(FaultyTerminalStyle);

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    /**
     * Pattern scale.
     * @group Props
     */
    readonly scale = input(1.2);
    /**
     * Digit grid density on x and y.
     * @group Props
     */
    readonly gridMul = input<[number, number]>([2, 1]);
    /**
     * Digit size inside each cell.
     * @group Props
     */
    readonly digitSize = input(1.5);
    /**
     * Animation speed.
     * @group Props
     */
    readonly timeScale = input(0.8);
    /**
     * Freeze the animation.
     * @group Props
     */
    readonly pause = input(false);
    /**
     * Scanline strength.
     * @group Props
     */
    readonly scanlineIntensity = input(0.3);
    /**
     * Glitch displacement multiplier.
     * @group Props
     */
    readonly glitchAmount = input(1);
    /**
     * Flicker strength.
     * @group Props
     */
    readonly flickerAmount = input(1);
    /**
     * Pattern noise amplitude.
     * @group Props
     */
    readonly noiseAmp = input(1);
    /**
     * Chromatic aberration in pixels. Costs two extra passes per pixel.
     * @group Props
     */
    readonly chromaticAberration = input(0);
    /**
     * Dither strength; `true` equals 1.
     * @group Props
     */
    readonly dither = input<number | boolean>(0);
    /**
     * Screen curvature.
     * @group Props
     */
    readonly curvature = input(0.2);
    /**
     * Terminal color, any CSS color. Defaults to the `--p-faulty-terminal-screen-tint` design token.
     * @group Props
     */
    readonly tint = input<string | undefined>(undefined);
    /**
     * Light digits up near the pointer.
     * @group Props
     */
    readonly mouseReact = input(true);
    /**
     * Strength of the pointer glow.
     * @group Props
     */
    readonly mouseStrength = input(0.2);
    /**
     * Fade the digits in cell by cell on load.
     * @group Props
     */
    readonly pageLoadAnimation = input(true);
    /**
     * Brightness multiplier.
     * @group Props
     */
    readonly brightness = input(1);
    /**
     * Render scale, 0.25 to 1. Lower costs less GPU.
     * @group Props
     */
    readonly quality = input(0.75);

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private load = 0;

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        FAULTY_TERMINAL_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 1.5 }),
        (sc) => {
            sc.set('uOffset', Math.random() * 80);
            // Reduced motion draws a single frame: skip the load-in so the digits are visible.
            if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.load = 2;
            sc.onFrame = (dt) => {
                this.load += dt;
                sc.set('uLoad', Math.min(this.load / 2, 1));
            };
            sc.trackPointer(this.host, 0.2);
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
            const tint = this.tint();
            if (!sc) return;
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            const dither = this.dither();
            sc.set('uScale', this.scale());
            sc.set('uGridMul', this.gridMul());
            sc.set('uDigitSize', this.digitSize());
            sc.set('uScanline', this.scanlineIntensity());
            sc.set('uGlitch', this.glitchAmount());
            sc.set('uFlicker', this.flickerAmount());
            sc.set('uNoiseAmp', this.noiseAmp());
            sc.set('uChroma', this.chromaticAberration());
            sc.set('uDither', typeof dither === 'boolean' ? (dither ? 1 : 0) : dither);
            sc.set('uCurvature', this.curvature());
            sc.set('uTint', resolveCssColor(host, tint || style.getPropertyValue('--faulty-terminal-screen-tint'), FALLBACK));
            sc.set('uUseMouse', this.mouseReact() ? 1 : 0);
            sc.set('uMouseStrength', this.mouseStrength());
            sc.set('uUseLoad', this.pageLoadAnimation() ? 1 : 0);
            sc.set('uBrightness', this.brightness());
            sc.set('uLoad', this.pageLoadAnimation() ? Math.min(this.load / 2, 1) : 1);
            sc.setSpeed(this.pause() ? 0 : this.timeScale());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
