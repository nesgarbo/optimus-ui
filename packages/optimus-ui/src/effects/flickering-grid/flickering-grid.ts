import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { CanvasLoop, FxCanvas, FxChainBackend, resolveCssColor, Rgb, useCanvasLoop, useFxChain } from '@openng/optimus-ui/effects/core';
import { FLICKERING_GRID_SHADER } from './flickering-grid.shader';
import type { FlickeringGridPassThrough } from '@openng/optimus-ui/types/flickeringgrid';
import { gridSize } from './flickering-grid.logic';
import { FlickeringGridStyle } from './style/flickeringgridstyle';

const FLICKERINGGRID_INSTANCE = new InjectionToken<FlickeringGrid>('FLICKERINGGRID_INSTANCE');

/**
 * A grid of squares that randomly flicker. WebGPU first: one fragment shader finds the cell of each
 * pixel and hashes its opacity from the cell id and the time, so there is no per-cell loop in JS
 * (WebGL2 fallback, then Canvas2D with a Float32Array of opacities as the last resort).
 * DPR capped, paused off screen, static for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-flickering-grid',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #gpu [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas><canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true" [hidden]="backend() !== 'canvas2d'"></canvas><ng-content />`,
    host: { '[class]': "cx('root')", '[style.--fg-color]': 'color()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [FlickeringGridStyle, { provide: FLICKERINGGRID_INSTANCE, useExisting: FlickeringGrid }, { provide: PARENT_INSTANCE, useExisting: FlickeringGrid }]
})
export class FlickeringGrid extends BaseComponent<FlickeringGridPassThrough> {
    componentName = 'FlickeringGrid';

    $pcFlickeringGrid: FlickeringGrid | undefined = inject(FLICKERINGGRID_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(FlickeringGridStyle);

    /**
     * Square side in px.
     * @group Props
     */
    readonly squareSize = input(4);
    /**
     * Gap between squares in px.
     * @group Props
     */
    readonly gridGap = input(6);
    /**
     * Chance per second that a square changes opacity, 0 to 1.
     * @group Props
     */
    readonly flickerChance = input(0.3);
    /**
     * Square color, any CSS color. Defaults to the `--p-flickeringgrid-square-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Maximum square opacity, 0 to 1.
     * @group Props
     */
    readonly maxOpacity = input(0.3);

    /**
     * Active backend: `pending` until the first decision, then `webgpu`, `webgl2` or `canvas2d`.
     * @group Props
     */
    readonly backend = signal<FxChainBackend>('pending');

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly gpuCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    private loop?: CanvasLoop;
    private rgb: Rgb = [0.42, 0.45, 0.5];
    private clock = 0;
    private squares = new Float32Array(0);
    private cols = 0;
    private rows = 0;
    /** Bumped when the page theme changes, so the token color is read again. */
    private readonly themeVersion = signal(0);
    private fill = 'rgb(107 114 128)';

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        const startCanvas2d = () =>
            (this.loop = useCanvasLoop({
                canvas: () => this.canvas().nativeElement,
                resize: (w, h) => {
                    const { cols, rows } = gridSize(w, h, this.squareSize(), this.gridGap());
                    this.cols = cols;
                    this.rows = rows;
                    this.squares = new Float32Array(cols * rows);
                    for (let i = 0; i < this.squares.length; i++) this.squares[i] = Math.random() * this.maxOpacity();
                },
                draw: ({ ctx, width, height, dt }) => {
                    const max = this.maxOpacity();
                    const sq = this.squareSize();
                    const cell = sq + this.gridGap();
                    const p = this.flickerChance() * dt;
                    const s = this.squares;
                    if (s.length !== this.cols * this.rows || gridSize(width, height, sq, this.gridGap()).cols !== this.cols) {
                        const g = gridSize(width, height, sq, this.gridGap());
                        this.cols = g.cols;
                        this.rows = g.rows;
                        this.squares = new Float32Array(g.cols * g.rows).map(() => Math.random() * max);
                    }
                    ctx.clearRect(0, 0, width, height);
                    ctx.fillStyle = this.fill;
                    for (let i = 0; i < this.squares.length; i++) {
                        if (p > 0 && Math.random() < p) this.squares[i] = Math.random() * max;
                        ctx.globalAlpha = this.squares[i];
                        ctx.fillRect((i % this.cols) * cell, Math.floor(i / this.cols) * cell, sq, sq);
                    }
                    ctx.globalAlpha = 1;
                }
            }));
        const fx = useFxChain({
            canvas: () => this.gpuCanvas().nativeElement,
            shader: FLICKERING_GRID_SHADER,
            options: () => ({ maxPixelRatio: 2 }),
            setup: (f) => {
                this.rgb = this.resolveRgb();
                this.push(f);
                f.onFrame = (dt) => {
                    this.clock += this.flickerChance() * dt;
                    f.set('uClock', this.clock);
                    f.set('uDpr', Math.min(2, window.devicePixelRatio || 1));
                };
            },
            backend: this.backend,
            fallback: () => startCanvas2d()
        });
        afterNextRender(() => {
            const observer = new MutationObserver(() => this.themeVersion.update((v) => v + 1));
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
            destroyRef.onDestroy(() => observer.disconnect());
            this.themeVersion.update((v) => v + 1);
        });
        effect(() => {
            if (!this.themeVersion()) return;
            this.color();
            const [r, g, b] = (this.rgb = this.resolveRgb());
            this.fill = `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;
            this.squareSize();
            this.gridGap();
            this.maxOpacity();
            const f = fx();
            if (f) this.push(f);
            this.loop?.redraw();
        });
    }

    private resolveRgb(): Rgb {
        const host = this.el.nativeElement as HTMLElement;
        return resolveCssColor(host, getComputedStyle(host).getPropertyValue('--fg-color'), [0.42, 0.45, 0.5]);
    }

    private push(fx: FxCanvas): void {
        fx.set('uColor', this.rgb);
        fx.set('uMax', this.maxOpacity());
        fx.set('uSquare', this.squareSize());
        fx.set('uCell', this.squareSize() + this.gridGap());
        fx.set('uDpr', Math.min(2, window.devicePixelRatio || 1));
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
