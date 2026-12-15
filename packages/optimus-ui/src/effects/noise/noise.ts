import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, NgZone, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { FxCanvas, FxChainBackend, resolveCssColor, Rgb, useFxChain } from '@openng/optimus-ui/effects/core';
import { NOISE_SHADER } from './noise.shader';
import type { NoisePassThrough } from '@openng/optimus-ui/types/noise';
import { NoiseStyle } from './style/noisestyle';

const NOISE_INSTANCE = new InjectionToken<Noise>('NOISE_INSTANCE');

/**
 * Animated film grain. WebGPU first: one fragment shader hashes every pixel of a repeating tile
 * (WebGL2 fallback, then a Canvas2D tile as the last resort). The tile is regenerated every few frames.
 * Pauses off screen, draws a single frame for reduced motion.
 * Put it over other content; it never takes pointer events.
 * @group Components
 */
@Component({
    selector: 'p-noise',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #gpu [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas><canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true" [hidden]="backend() !== 'canvas2d'"></canvas>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [NoiseStyle, { provide: NOISE_INSTANCE, useExisting: Noise }, { provide: PARENT_INSTANCE, useExisting: Noise }]
})
export class Noise extends BaseComponent<NoisePassThrough> {
    componentName = 'Noise';

    $pcNoise: Noise | undefined = inject(NOISE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(NoiseStyle);

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    /**
     * Edge of the random tile in pixels.
     * @group Props
     */
    readonly patternSize = input(250);
    /**
     * Horizontal grain scale.
     * @group Props
     */
    readonly patternScaleX = input(1);
    /**
     * Vertical grain scale.
     * @group Props
     */
    readonly patternScaleY = input(1);
    /**
     * The tile is regenerated every this many frames.
     * @group Props
     */
    readonly patternRefreshInterval = input(2);
    /**
     * Grain opacity, 0 to 255.
     * @group Props
     */
    readonly patternAlpha = input(50);
    /**
     * Grain color, any CSS color. Defaults to the `--p-noise-grain-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);

    /**
     * Active backend: `pending` until the first decision, then `webgpu`, `webgl2` or `canvas2d`.
     * @group Props
     */
    readonly backend = signal<FxChainBackend>('pending');

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly gpuCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    private readonly zone = inject(NgZone);
    private readonly destroyRef = inject(DestroyRef);
    private readonly ready = signal(false);
    private redraw: () => void = () => undefined;
    private rgb: Rgb = [1, 1, 1];

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            const observer = new MutationObserver(() => this.themeVersion.update((v) => v + 1));
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
            destroyRef.onDestroy(() => observer.disconnect());
        });
        let frame = 0;
        const fx = useFxChain({
            canvas: () => this.gpuCanvas().nativeElement,
            shader: NOISE_SHADER,
            options: () => ({ maxPixelRatio: 2 }),
            setup: (f) => {
                this.rgb = this.resolveRgb();
                this.push(f);
                // The grain steps every `patternRefreshInterval` frames, like the Canvas2D tile.
                f.onFrame = () => f.set('uSeed', Math.floor(frame++ / Math.max(1, this.patternRefreshInterval())) % 65536);
            },
            backend: this.backend,
            fallback: () => afterNextRender(() => this.zone.runOutsideAngular(() => this.start()))
        });
        effect(() => {
            this.themeVersion();
            this.rgb = this.resolveRgb();
            this.patternSize();
            this.patternScaleX();
            this.patternScaleY();
            this.patternAlpha();
            const f = fx();
            if (f) this.push(f);
            if (this.ready()) this.redraw();
        });
    }

    private push(fx: FxCanvas): void {
        fx.set('uColor', this.rgb);
        fx.set('uAlpha', Math.min(1, Math.max(0, this.patternAlpha() / 255)));
        fx.set('uSize', Math.max(1, Math.round(this.patternSize())));
        fx.set('uScale', [this.patternScaleX() || 1, this.patternScaleY() || 1]);
    }

    private resolveRgb(): Rgb {
        const host = this.el.nativeElement as HTMLElement;
        return resolveCssColor(host, this.color() || getComputedStyle(host).getPropertyValue('--noise-grain-color'), [1, 1, 1]);
    }

    private start(): void {
        this.rgb = this.resolveRgb();
        const canvas = this.canvas().nativeElement;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const tile = document.createElement('canvas');
        const tctx = tile.getContext('2d');
        if (!tctx) return;
        let data: ImageData | undefined;
        let frame = 0;
        let raf = 0;
        let visible = true;
        let running = false;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

        const resize = () => {
            const dpr = window.devicePixelRatio || 1;
            canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
            canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
        };
        const fillTile = () => {
            const size = Math.max(1, Math.round(this.patternSize()));
            if (!data || data.width !== size) {
                tile.width = tile.height = size;
                data = tctx.createImageData(size, size);
            }
            const [r, g, b] = this.rgb.map((c) => c * 255);
            const alpha = this.patternAlpha();
            const px = data.data;
            for (let i = 0; i < px.length; i += 4) {
                const v = Math.random();
                px[i] = r * v;
                px[i + 1] = g * v;
                px[i + 2] = b * v;
                px[i + 3] = alpha;
            }
            tctx.putImageData(data, 0, 0);
        };
        const draw = () => {
            const sx = this.patternScaleX() || 1;
            const sy = this.patternScaleY() || 1;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.scale(sx, sy);
            ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
            ctx.fillRect(0, 0, canvas.width / sx, canvas.height / sy);
        };
        const tick = () => {
            if (!running) return;
            if (frame++ % Math.max(1, this.patternRefreshInterval()) === 0) {
                fillTile();
                draw();
            }
            raf = requestAnimationFrame(tick);
        };
        const update = () => {
            const should = visible && !document.hidden && !reduced;
            if (should && !running) {
                running = true;
                raf = requestAnimationFrame(tick);
            } else if (!should && running) {
                running = false;
                cancelAnimationFrame(raf);
            }
        };
        this.redraw = () => {
            fillTile();
            draw();
        };

        resize();
        this.redraw();
        const ro = new ResizeObserver(() => {
            resize();
            if (!running) this.redraw();
        });
        ro.observe(canvas);
        const io = new IntersectionObserver(([e]) => {
            visible = !!e?.isIntersecting;
            update();
        });
        io.observe(canvas);
        document.addEventListener('visibilitychange', update);
        update();
        this.ready.set(true);
        this.destroyRef.onDestroy(() => {
            running = false;
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            document.removeEventListener('visibilitychange', update);
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
