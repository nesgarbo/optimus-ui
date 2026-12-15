import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { CanvasLoop, FxCanvas, FxChainBackend, useCanvasLoop, useFxChain } from '@openng/optimus-ui/effects/core';
import { landGrid, quadHead, rgba, themeColor, themeRgb, useThemeVersion } from '@openng/optimus-ui/effects/globe';
import type { DottedMapPassThrough } from '@openng/optimus-ui/types/dotted-map';
import { DOTTED_MAP_SHADER } from './dotted-map.shader';
import { cssToRgba, landFlags, MAX_ROUTES, packRoutes } from './dotted-map.logic';
import { DottedMapStyle } from './style/dottedmapstyle';

const DOTTED_MAP_INSTANCE = new InjectionToken<DottedMap>('DOTTED_MAP_INSTANCE');

/**
 * A connection line between two coordinates.
 * @group Interface
 */
export interface DottedMapRoute {
    start: { lat: number; lng: number };
    end: { lat: number; lng: number };
}

const DEFAULT_ROUTES: DottedMapRoute[] = [
    { start: { lat: 64.2008, lng: -149.4937 }, end: { lat: 34.0522, lng: -118.2437 } },
    { start: { lat: 64.2008, lng: -149.4937 }, end: { lat: -15.7975, lng: -47.8919 } },
    { start: { lat: -15.7975, lng: -47.8919 }, end: { lat: 38.7223, lng: -9.1393 } },
    { start: { lat: 51.5074, lng: -0.1278 }, end: { lat: 28.6139, lng: 77.209 } },
    { start: { lat: 28.6139, lng: 77.209 }, end: { lat: 43.1332, lng: 131.9113 } },
    { start: { lat: 28.6139, lng: 77.209 }, end: { lat: -1.2921, lng: 36.8219 } }
];

/**
 * Dotted world map with animated connection lines. WebGPU first: one fragment shader draws the land
 * dots (read from a data texture baked from the embedded bitmask), the curved lines, the end markers
 * and the pulse (WebGL2 fallback, then Canvas2D as the last resort). The GPU draws up to 32 lines.
 * The land comes from a 2 KB embedded bitmask, so there is no dependency and no worker.
 * The host keeps a 2:1 aspect ratio.
 * @group Components
 */
@Component({
    selector: 'p-dotted-map',
    standalone: true,
    template: `<canvas #gpu [class]="cx('canvas')" [pBind]="ptm('canvas')" role="img" [attr.aria-label]="ariaLabel()"></canvas
        ><canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" role="img" [attr.aria-label]="ariaLabel()" [hidden]="backend() !== 'canvas2d'"></canvas>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    imports: [BindModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DottedMapStyle, { provide: DOTTED_MAP_INSTANCE, useExisting: DottedMap }, { provide: PARENT_INSTANCE, useExisting: DottedMap }]
})
export class DottedMap extends BaseComponent<DottedMapPassThrough> {
    componentName = 'DottedMap';

    $pcDottedMap: DottedMap | undefined = inject(DOTTED_MAP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(DottedMapStyle);

    /**
     * Connections drawn as curved lines between two coordinates.
     * @group Props
     */
    readonly routes = input<DottedMapRoute[]>(DEFAULT_ROUTES);
    /**
     * Color of the lines, any CSS color. Defaults to the `--p-dotted-map-line-color` design token.
     * @group Props
     */
    readonly lineColor = input<string | undefined>(undefined);
    /**
     * Fill behind the map. Defaults to the `--p-dotted-map-background` design token, transparent when empty.
     * @group Props
     */
    readonly backgroundColor = input<string | undefined>(undefined);
    /**
     * Color of the land dots. Defaults to the `--p-dotted-map-map-color` design token.
     * @group Props
     */
    readonly mapColor = input<string | undefined>(undefined);
    /**
     * Shape of the dots.
     * @group Props
     */
    readonly dotShape = input<'circle' | 'hexagon'>('circle');
    /**
     * Dot radius in grid steps (0 to 0.5).
     * @group Props
     */
    readonly dotRadius = input(0.22);
    /**
     * Grid rows from pole to pole. More rows mean smaller, denser dots.
     * @group Props
     */
    readonly rows = input(100);
    /**
     * Animate the lines. When false they are drawn complete.
     * @group Props
     */
    readonly animated = input(false);
    /**
     * Accessible label of the canvas.
     * @group Props
     */
    readonly ariaLabel = input('World map');

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = useThemeVersion();
    private readonly colors = computed(() => {
        this.themeVersion();
        const host = this.el.nativeElement as HTMLElement;
        return {
            line: themeRgb(host, this.lineColor(), '--dotted-map-line', [0.05, 0.65, 0.91]),
            land: themeColor(host, this.mapColor(), '--dotted-map-land', 'rgba(0,0,0,0.4)'),
            background: themeColor(host, this.backgroundColor(), '--dotted-map-background', '')
        };
    });
    /**
     * Active backend: `pending` until the first decision, then `webgpu`, `webgl2` or `canvas2d`.
     * @group Props
     */
    readonly backend = signal<FxChainBackend>('pending');

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly gpuCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    private readonly grid = computed(() => landGrid(this.rows()));
    private layer?: HTMLCanvasElement;
    private layerKey = '';
    private time = 0;

    /** Land flags of the dot grid, baked for the GPU. Depends on `rows` only. */
    private readonly flags = computed(() => landFlags(this.rows()));
    private uploaded?: ReturnType<typeof landFlags>;
    private loop?: CanvasLoop;

    constructor() {
        super();
        const fx = useFxChain({
            canvas: () => this.gpuCanvas().nativeElement,
            shader: DOTTED_MAP_SHADER,
            // Not animated: one static image (the lines are drawn complete), no running loop.
            options: () => ({ maxPixelRatio: 2, ...(this.animated() ? {} : { freeze: true }) }),
            setup: (f) => this.push(f),
            backend: this.backend,
            fallback: () => this.startCanvas2d()
        });
        effect(() => {
            this.grid();
            this.routes();
            this.colors();
            this.dotShape();
            this.dotRadius();
            this.animated();
            const f = fx();
            if (f) this.push(f);
            this.loop?.redraw();
        });
    }

    private push(fx: FxCanvas): void {
        const flags = this.flags();
        const colors = this.colors();
        const routes = packRoutes(this.routes());
        if (this.uploaded !== flags || !this.uploaded) {
            fx.setTexture(flags.cols, flags.rows, flags.data);
            this.uploaded = flags;
        }
        fx.set('uLand', cssToRgba(colors.land, [0, 0, 0, 0.4]));
        fx.set('uBg', cssToRgba(colors.background));
        fx.set('uLine', colors.line);
        fx.set('uGeom', [flags.step, flags.rows, flags.cols, this.dotRadius()]);
        fx.set('uOpts', [this.dotShape() === 'hexagon' ? 1 : 0, this.animated() ? 1 : 0, Math.min(2, window.devicePixelRatio || 1), routes.length]);
        for (let i = 0; i < MAX_ROUTES; i++) fx.set(`uRoute${i}`, routes[i] ?? [0, 0, 0, 0]);
        fx.setFreeze(!this.animated());
    }

    private startCanvas2d(): void {
        this.loop = useCanvasLoop({
            canvas: () => this.canvas()?.nativeElement,
            maxPixelRatio: 2,
            draw: ({ ctx, width, height, dt }) => {
                this.time += dt;
                // Nothing moves when not animated: the single static frame comes from redraw().
                if (dt > 0 && !this.animated()) return;
                this.draw(ctx, width, height);
            }
        });
    }

    private draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
        const dpr = ctx.getTransform().a;
        ctx.clearRect(0, 0, w, h);
        const bg = this.colors().background;
        if (bg) {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);
        }
        const key = [w, h, dpr, this.rows(), this.colors().land, this.dotShape(), this.dotRadius()].join('|');
        if (!this.layer || key !== this.layerKey) {
            this.layerKey = key;
            this.layer = this.buildLayer(w, h, dpr);
        }
        ctx.drawImage(this.layer, 0, 0, w, h);
        this.drawRoutes(ctx, w, h);
    }

    private buildLayer(w: number, h: number, dpr: number): HTMLCanvasElement {
        const el = this.layer ?? document.createElement('canvas');
        el.width = Math.max(1, Math.round(w * dpr));
        el.height = Math.max(1, Math.round(h * dpr));
        const c = el.getContext('2d')!;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, w, h);
        const s = w / 360;
        const rad = Math.max(0.2, this.dotRadius() * (180 / this.rows()) * s);
        const hex = this.dotShape() === 'hexagon';
        const path = new Path2D();
        for (const d of this.grid()) {
            const x = (d.lng + 180) * s;
            const y = (90 - d.lat) * s;
            if (hex) {
                for (let i = 0; i < 6; i++) {
                    const a = (Math.PI / 3) * i + Math.PI / 6;
                    const px = x + rad * Math.cos(a);
                    const py = y + rad * Math.sin(a);
                    if (i) path.lineTo(px, py);
                    else path.moveTo(px, py);
                }
                path.closePath();
            } else {
                path.moveTo(x + rad, y);
                path.arc(x, y, rad, 0, Math.PI * 2);
            }
        }
        c.fillStyle = this.colors().land;
        c.fill(path);
        return el;
    }

    private drawRoutes(ctx: CanvasRenderingContext2D, w: number, h: number): void {
        const color = this.colors().line;
        const s = w / 360;
        const animated = this.animated() && this.time > 0;
        const draw = 2; // seconds spent drawing a line
        const hold = 1.6;
        const fade = 1.2;
        const cycle = draw + hold + fade;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1, w * 0.0016);
        this.routes().forEach((r, i) => {
            const sx = (r.start.lng + 180) * s;
            const sy = (90 - r.start.lat) * s;
            const ex = (r.end.lng + 180) * s;
            const ey = (90 - r.end.lat) * s;
            const cx = (sx + ex) / 2;
            const cy = Math.min(sy, ey) - w * 0.0625;
            let progress = 1;
            let alpha = 1;
            if (animated) {
                const local = this.time - i * 0.5;
                if (local < 0) return;
                const phase = local % cycle;
                progress = Math.min(1, phase / draw);
                progress = 1 - Math.pow(1 - progress, 3);
                if (phase > draw + hold) alpha = 1 - (phase - draw - hold) / fade;
            }
            const head = quadHead(sx, sy, cx, cy, ex, ey, progress);
            const g = ctx.createLinearGradient(sx, sy, ex, ey);
            g.addColorStop(0, rgba(color, 0));
            g.addColorStop(0.15, rgba(color, alpha));
            g.addColorStop(0.85, rgba(color, alpha));
            g.addColorStop(1, rgba(color, 0));
            ctx.strokeStyle = g;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(head.cx, head.cy, head.ex, head.ey);
            ctx.stroke();

            // End points, with a pulse on the destination once the line arrives.
            ctx.fillStyle = rgba(color, alpha);
            const dot = Math.max(1.5, w * 0.003);
            for (const [x, y, show] of [
                [sx, sy, true],
                [ex, ey, progress >= 1]
            ] as const) {
                if (!show) continue;
                ctx.beginPath();
                ctx.arc(x, y, dot, 0, Math.PI * 2);
                ctx.fill();
            }
            if (animated && progress >= 1) {
                const k = (this.time * 0.8 + i * 0.3) % 1;
                ctx.strokeStyle = rgba(color, (1 - k) * 0.6 * alpha);
                ctx.beginPath();
                ctx.arc(ex, ey, dot * (1 + k * 4), 0, Math.PI * 2);
                ctx.stroke();
            }
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
