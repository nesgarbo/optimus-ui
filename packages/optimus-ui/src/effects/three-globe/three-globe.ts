import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, InjectionToken, input, runInInjectionContext, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { CanvasLoop, useCanvasLoop } from '@openng/optimus-ui/effects/core';
import {
    arcPoint,
    dotSpacing,
    GlobeBackend,
    GlobeView,
    landDots,
    mixRgb,
    packArcs,
    packHeader,
    rgba,
    RouteInput,
    routePoints,
    rotate,
    SphereFrame,
    themeColor,
    themeRgb,
    themeRgba,
    toVec,
    useGlobeDrag,
    useGlobeRenderer,
    useThemeVersion,
    Vec3
} from '@openng/optimus-ui/effects/globe';
import type { ThreeGlobePassThrough } from '@openng/optimus-ui/types/three-globe';
import { ThreeGlobeStyle } from './style/threeglobestyle';

const THREE_GLOBE_INSTANCE = new InjectionToken<ThreeGlobe>('THREE_GLOBE_INSTANCE');

/**
 * An arc between two locations.
 * @group Interface
 */
export interface ThreeGlobeArc {
    /** Start order. Arcs with a higher order start later in the first cycle. */
    order: number;
    /** Latitude of the start, in degrees. */
    startLat: number;
    /** Longitude of the start, in degrees. */
    startLng: number;
    /** Latitude of the end, in degrees. */
    endLat: number;
    /** Longitude of the end, in degrees. */
    endLng: number;
    /** Peak altitude as a fraction of the globe radius. */
    arcAlt: number;
    /** Overrides the palette color for this arc. */
    color?: string;
}

// [order, startLat, startLng, endLat, endLng, altitude]
const DEFAULT_ARCS: ThreeGlobeArc[] = (
    [
        [1, -19.89, -43.95, -22.91, -43.17, 0.1],
        [1, 28.61, 77.21, 3.14, 101.69, 0.2],
        [1, -19.89, -43.95, -1.3, 36.85, 0.5],
        [2, 1.35, 103.82, 35.68, 139.65, 0.2],
        [2, 51.51, -0.13, 3.14, 101.69, 0.3],
        [2, -15.79, -47.91, 36.16, -115.12, 0.3],
        [3, -33.87, 151.21, 22.32, 114.17, 0.3],
        [3, 21.31, -157.86, 40.71, -74.01, 0.3],
        [3, -6.21, 106.85, 51.51, -0.13, 0.3],
        [4, 11.99, 8.57, -15.6, -56.06, 0.5],
        [4, -34.6, -58.38, 22.32, 114.17, 0.7],
        [5, 14.6, 120.98, 51.51, -0.13, 0.3],
        [5, 34.05, -118.24, 48.86, -2.35, 0.2],
        [6, 37.57, 126.98, 35.68, 139.65, 0.1],
        [7, 52.52, 13.41, 34.05, -118.24, 0.2],
        [8, 49.28, -123.12, 52.37, 4.9, 0.2],
        [8, 1.35, 103.82, 40.71, -74.01, 0.5],
        [9, 22.32, 114.17, -22.91, -43.17, 0.7]
    ] as const
).map(([order, startLat, startLng, endLat, endLng, arcAlt]) => ({ order, startLat, startLng, endLat, endLng, arcAlt }));

const LIGHT = [-0.45, 0.55, 0.7];
const SEGMENTS = 40;

/**
 * Globe with animated arcs and pulse rings between locations. One fragment shader draws a lit sphere with
 * atmosphere, land dots from an embedded mask, arcs and rings: WebGPU first, WebGL2 as fallback, Canvas2D as the last resort.
 * Replaces the three.js original: no dependencies. Drag to rotate.
 * @group Components
 */
@Component({
    selector: 'p-three-globe',
    standalone: true,
    template: `<canvas #gpu [class]="cx('canvas')" [pBind]="ptm('canvas')" role="img" [attr.aria-label]="ariaLabel()" [hidden]="backend() !== 'pending' && backend() !== 'webgpu'"></canvas
        ><canvas #gl [class]="cx('canvas')" [pBind]="ptm('canvas')" role="img" [attr.aria-label]="ariaLabel()" [hidden]="backend() !== 'webgl2'"></canvas
        ><canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" role="img" [attr.aria-label]="ariaLabel()" [hidden]="backend() !== 'canvas2d'"></canvas>`,
    host: { '[class]': "cx('root')", '[attr.data-backend]': 'backend()' },
    hostDirectives: [Bind],
    imports: [BindModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [ThreeGlobeStyle, { provide: THREE_GLOBE_INSTANCE, useExisting: ThreeGlobe }, { provide: PARENT_INSTANCE, useExisting: ThreeGlobe }]
})
export class ThreeGlobe extends BaseComponent<ThreeGlobePassThrough> {
    componentName = 'ThreeGlobe';

    $pcThreeGlobe: ThreeGlobe | undefined = inject(THREE_GLOBE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(ThreeGlobeStyle);

    /**
     * Arcs between locations, drawn as animated great-circle trips.
     * @group Props
     */
    readonly arcs = input<ThreeGlobeArc[]>(DEFAULT_ARCS);
    /**
     * Arc and ring colors, assigned round-robin. Defaults to the `--p-three-globe-arcs-first|second|third` design tokens.
     * @group Props
     */
    readonly arcColors = input<string[] | undefined>(undefined);
    /**
     * Color of the sphere, any CSS color. Defaults to the `--p-three-globe-globe-color` design token.
     * @group Props
     */
    readonly globeColor = input<string | undefined>(undefined);
    /**
     * Color of the land dots. Defaults to the `--p-three-globe-land-color` design token.
     * @group Props
     */
    readonly landColor = input<string | undefined>(undefined);
    /**
     * Draw the atmosphere glow around the sphere.
     * @group Props
     */
    readonly showAtmosphere = input(true);
    /**
     * Color of the atmosphere glow. Defaults to the `--p-three-globe-atmosphere-color` design token.
     * @group Props
     */
    readonly atmosphereColor = input<string | undefined>(undefined);
    /**
     * Atmosphere thickness as a fraction of the globe radius.
     * @group Props
     */
    readonly atmosphereAltitude = input(0.1);
    /**
     * Light tint added to the lit side of the globe. Defaults to the `--p-three-globe-light-color` design token.
     * @group Props
     */
    readonly lightColor = input<string | undefined>(undefined);
    /**
     * Land dot size in pixels.
     * @group Props
     */
    readonly dotSize = input(1.1);
    /**
     * Number of sphere samples for the land dots.
     * @group Props
     */
    readonly samples = input(14000);
    /**
     * Duration of one arc trip in milliseconds.
     * @group Props
     */
    readonly arcTime = input(1000);
    /**
     * Visible fraction of an arc while it travels, 0 to 1.
     * @group Props
     */
    readonly arcLength = input(0.9);
    /**
     * Concentric pulse rings at the end of each arc, 0 hides them.
     * @group Props
     */
    readonly rings = input(1);
    /**
     * Maximum pulse ring radius in degrees.
     * @group Props
     */
    readonly ringRadius = input(6);
    /**
     * Rotate on its own. Honors the user's reduced motion setting.
     * @group Props
     */
    readonly autoRotate = input(true);
    /**
     * Auto rotation speed in degrees per second.
     * @group Props
     */
    readonly autoRotateSpeed = input(12);
    /**
     * Let the user drag to rotate.
     * @group Props
     */
    readonly draggable = input(true);
    /**
     * Initial latitude facing the viewer, in degrees.
     * @group Props
     */
    readonly latitude = input(20);
    /**
     * Initial longitude facing the viewer, in degrees.
     * @group Props
     */
    readonly longitude = input(-30);
    /**
     * Accessible label of the canvas.
     * @group Props
     */
    readonly ariaLabel = input('Globe with animated connections');

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly gpuCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    private readonly glCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gl');
    /** Backend in use: `pending` until the first decision, then `webgpu`, `webgl2` or `canvas2d`. */
    protected readonly backend = signal<GlobeBackend>('pending');
    private readonly view = new GlobeView();
    /** Land dots for the Canvas2D fallback only. The GPU backends compute them in the shader. */
    private readonly dots = computed(() => landDots(Math.min(40000, Math.max(1000, this.samples()))));
    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = useThemeVersion();
    private readonly colors = computed(() => {
        this.themeVersion();
        const host = this.el.nativeElement as HTMLElement;
        const fallback: [number, number, number][] = [
            [0.02, 0.71, 0.83],
            [0.23, 0.51, 0.96],
            [0.39, 0.4, 0.95]
        ];
        const custom = this.arcColors();
        return {
            globe: themeRgb(host, this.globeColor(), '--three-globe-globe', [0.02, 0.13, 0.34]),
            land: themeColor(host, this.landColor(), '--three-globe-land', 'rgba(255,255,255,0.7)'),
            landRgba: themeRgba(host, this.landColor(), '--three-globe-land', [1, 1, 1, 0.7]),
            atmosphere: themeRgb(host, this.atmosphereColor(), '--three-globe-atmosphere', [1, 1, 1]),
            light: themeRgb(host, this.lightColor(), '--three-globe-light', [0.22, 0.74, 0.97]),
            arcs: custom?.length ? custom.map((c) => themeRgb(host, c, '--three-globe-arc-1', [1, 1, 1])) : [1, 2, 3].map((n, i) => themeRgb(host, undefined, `--three-globe-arc-${n}`, fallback[i]))
        };
    });
    private readonly routes = computed(() => {
        const host = this.el.nativeElement as HTMLElement;
        const colors = this.colors().arcs;
        return this.arcs().map((a, i) => ({
            from: toVec(a.startLat, a.startLng),
            to: toVec(a.endLat, a.endLng),
            alt: a.arcAlt,
            order: a.order,
            color: a.color ? themeRgb(host, a.color, '--three-globe-arc-1', [1, 1, 1]) : (colors[i % Math.max(1, colors.length)] ?? [1, 1, 1])
        }));
    });
    /** The same routes with their polyline in globe space, for the GPU backends. */
    private readonly gpuRoutes = computed<RouteInput[]>(() => this.routes().map((r) => ({ ...r, points: routePoints(r.from, r.to, r.alt) })));
    /** Inputs that change the picture without touching the colors or routes, so a paused or static frame follows them. */
    private readonly look = computed(() => [this.samples(), this.dotSize(), this.showAtmosphere(), this.atmosphereAltitude(), this.arcTime(), this.arcLength(), this.rings(), this.ringRadius()].join('|'));
    private time = 0;
    private lastView = '';
    private canvas2d: CanvasLoop | undefined;

    private readonly gpu = useGlobeRenderer({
        gpuCanvas: () => this.gpuCanvas()?.nativeElement,
        glCanvas: () => this.glCanvas()?.nativeElement,
        backend: this.backend,
        fill: (frame, data) => this.fill(frame, data),
        fallback: () => runInInjectionContext(this.injector, () => this.startCanvas2d())
    });

    constructor() {
        super();
        useGlobeDrag(
            () => this.el.nativeElement as HTMLElement,
            this.view,
            () => this.draggable(),
            () => this.redraw()
        );
        effect(() => {
            const key = `${this.longitude()}|${this.latitude()}`;
            if (key !== this.lastView) {
                this.lastView = key;
                this.view.lng = this.longitude();
                this.view.lat = this.latitude();
            }
            this.gpuRoutes();
            this.colors();
            this.look();
            this.redraw();
        });
    }

    private redraw(): void {
        this.gpu.redraw();
        this.canvas2d?.redraw();
    }

    /** Moves the view and the clock on by `dt`. One call per frame, on any backend. */
    private advance(dt: number): void {
        this.time += dt;
        if (dt > 0 && this.autoRotate() && !this.view.dragging) this.view.lng += this.autoRotateSpeed() * dt;
    }

    /** Fills the data block of one GPU frame (WebGPU and WebGL2 share it). Returns the number of arcs. */
    private fill(frame: SphereFrame, data: Float32Array): number {
        this.advance(frame.dt);
        const { globe, landRgba, atmosphere, light } = this.colors();
        const alt = Math.max(0, this.atmosphereAltitude());
        const radius = Math.min(frame.width, frame.height) / 2 / (1 + Math.max(alt, 0.35));
        const rotation = this.view.rotation();
        const atm = this.showAtmosphere();
        const arcs = packArcs(data, this.gpuRoutes(), rotation, this.time, { travel: Math.max(100, this.arcTime()) / 1000, length: Math.min(1, Math.max(0.05, this.arcLength())), rings: Math.round(this.rings()) });
        packHeader(data, frame, {
            time: this.time,
            radius,
            rotation,
            base: globe,
            specular: 0.14,
            land: landRgba,
            halo: atmosphere,
            haloStrength: atm ? 0.4 : 0,
            haloExtent: alt * 1.6,
            rim: atm ? 0.6 : 0,
            tint: light,
            tintAmount: 0.22,
            marker: [1, 1, 1],
            dotRadius: Math.max(0.5 * frame.dpr, this.dotSize() * (radius / 220)),
            dotSpacing: dotSpacing(Math.min(40000, Math.max(1000, this.samples()))),
            fill: 0.2,
            dotLit: false,
            limbDarken: 0.55,
            diffuse: 1,
            markers: 0,
            arcs,
            arcWidth: Math.max(1.2 * frame.dpr, radius * 0.008),
            rings: Math.round(this.rings()),
            ringRadius: (this.ringRadius() * Math.PI) / 180
        });
        return arcs;
    }

    /** Last resort backend. Needs the injection context for the loop. */
    private startCanvas2d(): void {
        this.canvas2d = useCanvasLoop({
            canvas: () => this.canvas()?.nativeElement,
            maxPixelRatio: 2,
            draw: ({ ctx, width, height, dt }) => this.draw(ctx, width, height, dt)
        });
    }

    private draw(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number): void {
        const view = this.view;
        this.advance(dt);
        const cx = w / 2;
        const cy = h / 2;
        const alt = Math.max(0, this.atmosphereAltitude());
        const r = Math.min(w, h) / 2 / (1 + Math.max(alt, 0.35));
        const { globe, land, atmosphere: atm, light } = this.colors();
        const rot = view.rotation();
        ctx.clearRect(0, 0, w, h);

        if (this.showAtmosphere()) {
            const g = ctx.createRadialGradient(cx, cy, r * 0.98, cx, cy, r * (1 + alt * 1.6));
            g.addColorStop(0, rgba(atm, 0.35));
            g.addColorStop(1, rgba(atm, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, r * (1 + alt * 1.6), 0, Math.PI * 2);
            ctx.fill();
        }

        const body = ctx.createRadialGradient(cx + LIGHT[0] * r * 0.5, cy - LIGHT[1] * r * 0.5, r * 0.05, cx, cy, r);
        body.addColorStop(0, rgba(mixRgb(globe, light, 0.22), 1));
        body.addColorStop(0.65, rgba(globe, 1));
        body.addColorStop(1, rgba(mixRgb(globe, [0, 0, 0], 0.55), 1));
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Land dots.
        const pts = this.dots();
        const v: Vec3 = [0, 0, 0];
        const dotR = Math.max(0.5, this.dotSize() * (r / 220));
        const path = new Path2D();
        for (let i = 0; i < pts.length; i += 3) {
            rotate(pts[i], pts[i + 1], pts[i + 2], rot, v);
            if (v[2] <= 0.04) continue;
            const px = cx + v[0] * r;
            const py = cy - v[1] * r;
            path.moveTo(px + dotR, py);
            path.arc(px, py, dotR * (0.5 + 0.5 * v[2]), 0, Math.PI * 2);
        }
        ctx.fillStyle = land;
        ctx.fill(path);

        this.drawArcs(ctx, cx, cy, r);
    }

    /** True when a rotated point is not hidden by the sphere. */
    private static visible(p: Vec3): boolean {
        return p[2] > 0 || p[0] * p[0] + p[1] * p[1] > 1;
    }

    private drawArcs(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
        const rot = this.view.rotation();
        const travel = Math.max(100, this.arcTime()) / 1000;
        const cycle = travel * 2.2;
        const len = Math.min(1, Math.max(0.05, this.arcLength()));
        const p: Vec3 = [0, 0, 0];
        const q: Vec3 = [0, 0, 0];
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1, r * 0.006);
        for (const route of this.routes()) {
            const local = this.time - route.order * travel * 0.3;
            if (local < 0 && this.time > 0) continue;
            const phase = (local % cycle) / travel; // 0..1 travelling, then idle
            const head = Math.min(1 + len, phase);
            const tail = Math.max(0, head - len);
            const end = Math.min(1, head);

            // Faint track, or the full arc in a static frame.
            this.trace(ctx, route, rot, 0, 1, cx, cy, r, p);
            ctx.strokeStyle = rgba(route.color, this.time === 0 ? 0.6 : 0.1);
            ctx.stroke();

            if (this.time === 0) continue;
            if (end > tail) {
                const a = this.screen(route, tail, rot, cx, cy, r, p);
                const b = this.screen(route, end, rot, cx, cy, r, q);
                const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
                g.addColorStop(0, rgba(route.color, 0));
                g.addColorStop(1, rgba(route.color, 0.95));
                this.trace(ctx, route, rot, tail, end, cx, cy, r, p);
                ctx.strokeStyle = g;
                ctx.lineWidth = Math.max(1.2, r * 0.008);
                ctx.stroke();
                ctx.lineWidth = Math.max(1, r * 0.006);
            }

            // Pulse rings after arrival.
            const ringCount = Math.round(this.rings());
            const since = (local % cycle) - travel;
            if (ringCount > 0 && since >= 0 && since < travel * 1.2) {
                const k = since / (travel * 1.2);
                for (let n = 0; n < ringCount; n++) {
                    const kk = k - n * 0.18;
                    if (kk <= 0) continue;
                    this.ring(ctx, route.to, kk * this.ringRadius(), 1 - kk, route.color, rot, cx, cy, r);
                }
            }
        }
    }

    private screen(route: { from: Vec3; to: Vec3; alt: number }, t: number, rot: ReturnType<GlobeView['rotation']>, cx: number, cy: number, r: number, out: Vec3): Vec3 {
        arcPoint(route.from, route.to, t, route.alt, out);
        rotate(out[0], out[1], out[2], rot, out);
        return [cx + out[0] * r, cy - out[1] * r, out[2]];
    }

    /** Build a path along the arc between `t0` and `t1`, skipping parts hidden behind the sphere. */
    private trace(ctx: CanvasRenderingContext2D, route: { from: Vec3; to: Vec3; alt: number }, rot: ReturnType<GlobeView['rotation']>, t0: number, t1: number, cx: number, cy: number, r: number, tmp: Vec3): void {
        ctx.beginPath();
        let pen = false;
        const n = Math.max(2, Math.ceil(SEGMENTS * (t1 - t0)));
        for (let i = 0; i <= n; i++) {
            arcPoint(route.from, route.to, t0 + ((t1 - t0) * i) / n, route.alt, tmp);
            rotate(tmp[0], tmp[1], tmp[2], rot, tmp);
            if (!ThreeGlobe.visible(tmp)) {
                pen = false;
                continue;
            }
            const x = cx + tmp[0] * r;
            const y = cy - tmp[1] * r;
            if (pen) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
            pen = true;
        }
    }

    /** Circle of angular radius `deg` on the sphere around unit vector `c`. */
    private ring(ctx: CanvasRenderingContext2D, c: Vec3, deg: number, alpha: number, color: readonly number[], rot: ReturnType<GlobeView['rotation']>, cx: number, cy: number, r: number): void {
        const a = (deg * Math.PI) / 180;
        // Any vector not parallel to c gives a tangent basis.
        const ref: Vec3 = Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const e1: Vec3 = [c[1] * ref[2] - c[2] * ref[1], c[2] * ref[0] - c[0] * ref[2], c[0] * ref[1] - c[1] * ref[0]];
        const l = Math.hypot(...e1);
        e1[0] /= l;
        e1[1] /= l;
        e1[2] /= l;
        const e2: Vec3 = [c[1] * e1[2] - c[2] * e1[1], c[2] * e1[0] - c[0] * e1[2], c[0] * e1[1] - c[1] * e1[0]];
        const v: Vec3 = [0, 0, 0];
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= 36; i++) {
            const th = (i / 36) * Math.PI * 2;
            const k1 = Math.sin(a) * Math.cos(th);
            const k2 = Math.sin(a) * Math.sin(th);
            const ca = Math.cos(a);
            rotate(c[0] * ca + e1[0] * k1 + e2[0] * k2, c[1] * ca + e1[1] * k1 + e2[1] * k2, c[2] * ca + e1[2] * k1 + e2[2] * k2, rot, v);
            if (v[2] <= 0) {
                pen = false;
                continue;
            }
            const x = cx + v[0] * r;
            const y = cy - v[1] * r;
            if (pen) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
            pen = true;
        }
        ctx.strokeStyle = rgba(color, Math.max(0, alpha) * 0.8);
        ctx.stroke();
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
