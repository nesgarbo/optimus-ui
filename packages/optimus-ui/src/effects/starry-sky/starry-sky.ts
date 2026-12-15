import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { CanvasLoop, FxCanvas, FxChainBackend, resolveCssColor, Rgb, useCanvasLoop, useFxChain } from '@openng/optimus-ui/effects/core';
import type { StarrySkyPassThrough } from '@openng/optimus-ui/types/starrysky';
import { createStars, resolveField, ShootingStarOptions, ShootingStarSim, shotSegment, Star, StarFieldOptions, starCell, starChance, starOpacity } from './starry-sky.logic';
import { STARRYSKY_SHADER } from './starry-sky.shader';
import { StarrySkyStyle } from './style/starryskystyle';

const STARRYSKY_INSTANCE = new InjectionToken<StarrySky>('STARRYSKY_INSTANCE');

const rgb = ([r, g, b]: Rgb) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;

/**
 * Twinkling stars with occasional shooting stars. Drawn by one fragment shader, procedural so there is no
 * star list to keep: WebGPU first, WebGL2 next, Canvas2D (typed star list, single rAF loop) when neither
 * is available. DPR capped, paused off screen, a static sky for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-starry-sky',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #gpu [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas><canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true" [hidden]="backend() !== 'canvas2d'"></canvas><ng-content />`,
    host: { '[class]': "cx('root')", '[style.--ss-bottom]': 'skyColor()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [StarrySkyStyle, { provide: STARRYSKY_INSTANCE, useExisting: StarrySky }, { provide: PARENT_INSTANCE, useExisting: StarrySky }]
})
export class StarrySky extends BaseComponent<StarrySkyPassThrough> {
    componentName = 'StarrySky';

    $pcStarrySky: StarrySky | undefined = inject(STARRYSKY_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(StarrySkyStyle);

    /**
     * Bottom color of the sky gradient. Defaults to the `--p-starrysky-sky-bottom` design token.
     * @group Props
     */
    readonly skyColor = input<string | undefined>(undefined);
    /**
     * Star field settings.
     * @group Props
     */
    readonly stars = input<StarFieldOptions>({});
    /**
     * Shooting star settings. Colors default to the `--p-starrysky-shootingstar-*` design tokens.
     * @group Props
     */
    readonly shootingStars = input<ShootingStarOptions>({});
    /**
     * Turn shooting stars off.
     * @group Props
     */
    readonly disableShootingStars = input(false);

    /**
     * Active backend: `pending` until the first decision, then `webgpu`, `webgl2` or `canvas2d`.
     * @group Props
     */
    readonly backend = signal<FxChainBackend>('pending');

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly gpuCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    private readonly sim = new ShootingStarSim();
    private loop?: CanvasLoop;
    private field: Star[] = [];
    private clock = 0;
    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);
    private palette = { star: [1, 1, 1] as Rgb, head: [0.8, 0.56, 0.97] as Rgb, trail: [0.5, 0.87, 0.98] as Rgb, shotHead: [0.8, 0.56, 0.97] as Rgb, shotTrail: [0.5, 0.87, 0.98] as Rgb };
    private colors = { star: '#fff', head: '#cd8ef8', trail: '#80dffa' };

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            const observer = new MutationObserver(() => this.themeVersion.update((v) => v + 1));
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
            destroyRef.onDestroy(() => observer.disconnect());
            this.themeVersion.update((v) => v + 1);
        });
        // WebGPU, then WebGL2, then the Canvas2D implementation below.
        const fx = useFxChain({
            canvas: () => this.gpuCanvas().nativeElement,
            shader: STARRYSKY_SHADER,
            options: () => ({ maxPixelRatio: 2 }),
            setup: (f) => {
                this.resolve();
                this.push(f);
                f.onFrame = (dt) => this.frame(f, dt);
            },
            backend: this.backend,
            fallback: () => this.startCanvas2d()
        });
        effect(() => {
            if (!this.themeVersion()) return;
            this.skyColor();
            this.stars();
            this.shootingStars();
            this.resolve();
            this.loop?.redraw();
            const f = fx();
            if (f) this.push(f);
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }

    /** Read the star and shooting star colors, as the browser sees them from the host. */
    private resolve(): void {
        const host = this.el.nativeElement as HTMLElement;
        const style = getComputedStyle(host);
        const read = (n: string, fb: Rgb) => resolveCssColor(host, style.getPropertyValue(n), fb);
        const star = read('--ss-star', [1, 1, 1]);
        const head = read('--ss-head', [0.8, 0.56, 0.97]);
        const trail = read('--ss-trail', [0.5, 0.87, 0.98]);
        const o = this.shootingStars();
        this.palette = { star, head, trail, shotHead: o.starColor ? resolveCssColor(host, o.starColor, head) : head, shotTrail: o.trailColor ? resolveCssColor(host, o.trailColor, trail) : trail };
        this.colors = { star: rgb(star), head: rgb(head), trail: rgb(trail) };
    }

    /** Hand the star field and the colors to the shader. */
    private push(fx: FxCanvas): void {
        const f = resolveField(this.stars());
        const cell = starCell(f.density);
        fx.set('uCell', cell);
        fx.set('uChance', starChance(f.density, cell));
        fx.set('uTwinkle', [f.allTwinkle ? 1 : 0, f.twinkleProbability, f.minTwinkleSpeed, f.maxTwinkleSpeed]);
        fx.set('uStar', this.palette.star);
        fx.set('uShotHead', this.palette.shotHead);
        fx.set('uShotTrail', this.palette.shotTrail);
    }

    /** Per frame on the GPU paths: advance the shooting star on the CPU (one particle) and hand it to the shader. */
    private frame(fx: FxCanvas, dt: number): void {
        this.clock += dt;
        // The canvas can be a fresh one (WebGL2), so read it from FxCanvas every time.
        const el = fx.element;
        const w = el.clientWidth;
        const h = el.clientHeight;
        fx.set('uDpr', w ? el.width / w : 1);
        const shot = dt > 0 && !this.disableShootingStars() ? this.sim.update(this.shootingStars(), w, h, dt, this.clock) : null;
        if (shot) fx.set('uShot', shotSegment(shot, this.shootingStars().trailLength ?? 60));
        fx.set('uShotOn', shot ? 1 : 0);
    }

    private startCanvas2d(): void {
        this.loop = useCanvasLoop({
            canvas: () => this.canvas().nativeElement,
            resize: (w, h) => (this.field = createStars(w, h, this.stars())),
            draw: ({ ctx, width: w, height: h, dt, time }) => {
                ctx.clearRect(0, 0, w, h);
                ctx.fillStyle = this.colors.star;
                for (const s of this.field) {
                    ctx.globalAlpha = starOpacity(s, time);
                    ctx.beginPath();
                    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
                if (dt > 0 && !this.disableShootingStars()) this.drawShot(ctx, w, h, dt, time);
            }
        });
    }

    private drawShot(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, time: number): void {
        const o = this.shootingStars();
        const s = this.sim.update(o, w, h, dt, time);
        if (!s) return;
        const [hx, hy, tx, ty] = shotSegment(s, o.trailLength ?? 60);
        const g = ctx.createLinearGradient(tx, ty, hx, hy);
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.7, o.trailColor ?? this.colors.trail);
        g.addColorStop(1, o.starColor ?? this.colors.head);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();
    }
}
