import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, InjectionToken, input, runInInjectionContext, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { CanvasLoop, useCanvasLoop } from '@openng/optimus-ui/effects/core';
import type { GlobePassThrough } from '@openng/optimus-ui/types/globe';
import { GlobeBackend, useGlobeRenderer } from './globe-engine';
import { landDots, mixRgb, rgba, rotate, toVec } from './globe-math';
import { dotSpacing, packHeader, packMarkers, SphereFrame } from './globe-pack';
import { themeRgb, useThemeVersion } from './globe-theme';
import { GlobeView, useGlobeDrag } from './globe-view';
import { GlobeStyle } from './style/globestyle';

const GLOBE_INSTANCE = new InjectionToken<Globe>('GLOBE_INSTANCE');

/**
 * A marker on the globe.
 * @group Interface
 */
export interface GlobeMarker {
    /** `[latitude, longitude]` in degrees. */
    location: [number, number];
    /** Dot size, 0 to 1 (relative). Default 0.05. */
    size?: number;
}

const DEFAULT_MARKERS: GlobeMarker[] = [
    { location: [14.5995, 120.9842], size: 0.03 },
    { location: [19.076, 72.8777], size: 0.1 },
    { location: [23.8103, 90.4125], size: 0.05 },
    { location: [30.0444, 31.2357], size: 0.07 },
    { location: [39.9042, 116.4074], size: 0.08 },
    { location: [-23.5505, -46.6333], size: 0.1 },
    { location: [19.4326, -99.1332], size: 0.1 },
    { location: [40.7128, -74.006], size: 0.1 },
    { location: [34.6937, 135.5022], size: 0.05 },
    { location: [41.0082, 28.9784], size: 0.06 }
];

// Light comes from the upper left, towards the viewer.
const LIGHT = [-0.45, 0.55, 0.7];

/**
 * Dotted globe with markers. One fragment shader draws a lit sphere with a halo, land dots from an embedded mask
 * and pulsing markers: WebGPU first, WebGL2 as fallback, Canvas2D as the last resort.
 * Drag to rotate. No dependencies.
 * @group Components
 */
@Component({
    selector: 'p-globe',
    standalone: true,
    template: `<canvas #gpu [class]="cx('canvas')" [pBind]="ptm('canvas')" role="img" [attr.aria-label]="ariaLabel()" [hidden]="backend() !== 'pending' && backend() !== 'webgpu'"></canvas
        ><canvas #gl [class]="cx('canvas')" [pBind]="ptm('canvas')" role="img" [attr.aria-label]="ariaLabel()" [hidden]="backend() !== 'webgl2'"></canvas
        ><canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" role="img" [attr.aria-label]="ariaLabel()" [hidden]="backend() !== 'canvas2d'"></canvas>`,
    host: { '[class]': "cx('root')", '[attr.data-backend]': 'backend()' },
    hostDirectives: [Bind],
    imports: [BindModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [GlobeStyle, { provide: GLOBE_INSTANCE, useExisting: Globe }, { provide: PARENT_INSTANCE, useExisting: Globe }]
})
export class Globe extends BaseComponent<GlobePassThrough> {
    componentName = 'Globe';

    $pcGlobe: Globe | undefined = inject(GLOBE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(GlobeStyle);

    /**
     * Markers shown on the globe.
     * @group Props
     */
    readonly markers = input<GlobeMarker[]>(DEFAULT_MARKERS);
    /**
     * Number of sphere samples. About 30% become land dots.
     * @group Props
     */
    readonly samples = input(9000);
    /**
     * Initial longitude facing the viewer, in degrees.
     * @group Props
     */
    readonly longitude = input(0);
    /**
     * Initial latitude facing the viewer, in degrees.
     * @group Props
     */
    readonly latitude = input(17);
    /**
     * Rotate on its own. Honors the user's reduced motion setting.
     * @group Props
     */
    readonly autoRotate = input(true);
    /**
     * Auto rotation speed in degrees per second.
     * @group Props
     */
    readonly rotationSpeed = input(18);
    /**
     * Let the user drag to rotate.
     * @group Props
     */
    readonly draggable = input(true);
    /**
     * Globe diameter relative to the host, 0.2 to 1.
     * @group Props
     */
    readonly scale = input(0.92);
    /**
     * 0 keeps the token colors, 1 mixes them toward a dark globe with light dots.
     * @group Props
     */
    readonly dark = input(0);
    /**
     * Color of the sphere, any CSS color. Defaults to the `--p-globe-base-color` design token.
     * @group Props
     */
    readonly baseColor = input<string | undefined>(undefined);
    /**
     * Color of the land dots. Defaults to the `--p-globe-dot-color` design token.
     * @group Props
     */
    readonly dotColor = input<string | undefined>(undefined);
    /**
     * Color of the markers. Defaults to the `--p-globe-marker-color` design token.
     * @group Props
     */
    readonly markerColor = input<string | undefined>(undefined);
    /**
     * Color of the halo behind the sphere. Defaults to the `--p-globe-glow-color` design token.
     * @group Props
     */
    readonly glowColor = input<string | undefined>(undefined);
    /**
     * Strength of the shading, 0 to 1.
     * @group Props
     */
    readonly diffuse = input(0.6);
    /**
     * Accessible label of the canvas.
     * @group Props
     */
    readonly ariaLabel = input('Globe');

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly gpuCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    private readonly glCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gl');
    /** Backend in use: `pending` until the first decision, then `webgpu`, `webgl2` or `canvas2d`. */
    protected readonly backend = signal<GlobeBackend>('pending');
    private readonly view = new GlobeView();
    /** Land dots for the Canvas2D fallback only. The GPU backends compute them in the shader. */
    private readonly dots = computed(() => landDots(Math.min(40000, Math.max(500, this.samples()))));
    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = useThemeVersion();
    private readonly palette = computed(() => {
        this.themeVersion();
        const host = this.el.nativeElement as HTMLElement;
        const d = Math.min(1, Math.max(0, this.dark()));
        const base = mixRgb(themeRgb(host, this.baseColor(), '--globe-base', [1, 1, 1]), [0.07, 0.08, 0.12], d);
        const dot = mixRgb(themeRgb(host, this.dotColor(), '--globe-dot', [0.12, 0.16, 0.22]), [0.95, 0.96, 1], d);
        return { base, dot, marker: themeRgb(host, this.markerColor(), '--globe-marker', [0.98, 0.39, 0.08]), glow: themeRgb(host, this.glowColor(), '--globe-glow', [1, 1, 1]), dark: d };
    });
    /** Markers as unit vectors, for the GPU backends. */
    private readonly markerVecs = computed(() => this.markers().map((m) => ({ position: toVec(m.location[0], m.location[1]), size: m.size ?? 0.05 })));
    private pulse = 0;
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
            // Reset the view only when the initial angles change, not on every redraw.
            const key = `${this.longitude()}|${this.latitude()}`;
            if (key !== this.lastView) {
                this.lastView = key;
                this.view.lng = this.longitude();
                this.view.lat = this.latitude();
            }
            this.markerVecs();
            this.samples();
            this.palette();
            this.scale();
            this.diffuse();
            this.redraw();
        });
    }

    private redraw(): void {
        this.gpu.redraw();
        this.canvas2d?.redraw();
    }

    /** Moves the view and the clock on by `dt`. One call per frame, on any backend. */
    private advance(dt: number): void {
        if (dt > 0 && this.autoRotate() && !this.view.dragging) this.view.lng += this.rotationSpeed() * dt;
        this.pulse += dt;
    }

    /** Fills the data block of one GPU frame (WebGPU and WebGL2 share it). Returns the number of arcs (always 0). */
    private fill(frame: SphereFrame, data: Float32Array): number {
        this.advance(frame.dt);
        const { base, dot, marker, glow, dark } = this.palette();
        const radius = (Math.min(frame.width, frame.height) / 2) * Math.min(1, Math.max(0.2, this.scale())) * 0.9;
        const diffuse = Math.min(1, Math.max(0, this.diffuse()));
        const rotation = this.view.rotation();
        const markers = packMarkers(data, this.markerVecs(), rotation, radius, frame.dpr);
        packHeader(data, frame, {
            time: this.pulse,
            radius,
            rotation,
            base,
            specular: 0.06 * diffuse,
            land: [dot[0], dot[1], dot[2], 1],
            halo: glow,
            haloStrength: 0.28 * (0.6 + 0.4 * dark),
            haloExtent: 0.18,
            rim: 0.25,
            tint: [1, 1, 1],
            tintAmount: 0.15 * diffuse,
            marker,
            dotRadius: Math.max(0.7 * frame.dpr, radius * 0.0105),
            dotSpacing: dotSpacing(Math.min(40000, Math.max(500, this.samples()))),
            fill: 0.1,
            dotLit: true,
            limbDarken: 0.45 * diffuse * (1 - dark * 0.5),
            diffuse,
            markers,
            arcs: 0,
            arcWidth: 0,
            rings: 0,
            ringRadius: 0
        });
        return 0;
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
        const { base, dot, marker, glow, dark } = this.palette();
        const r = (Math.min(w, h) / 2) * Math.min(1, Math.max(0.2, this.scale())) * 0.9;
        const cx = w / 2;
        const cy = h / 2;
        const diffuse = Math.min(1, Math.max(0, this.diffuse()));
        ctx.clearRect(0, 0, w, h);

        // Glow behind the sphere.
        const halo = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.18);
        halo.addColorStop(0, rgba(glow, 0.28 * (0.6 + 0.4 * dark)));
        halo.addColorStop(1, rgba(glow, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
        ctx.fill();

        // Sphere body, lit from the upper left.
        const lx = cx + LIGHT[0] * r * 0.55;
        const ly = cy - LIGHT[1] * r * 0.55;
        const body = ctx.createRadialGradient(lx, ly, r * 0.05, cx, cy, r);
        const shade = (k: number) => mixRgb(base, [0, 0, 0], k * diffuse * (1 - dark * 0.5));
        body.addColorStop(0, rgba(mixRgb(base, [1, 1, 1], 0.15 * diffuse), 1));
        body.addColorStop(0.6, rgba(base, 1));
        body.addColorStop(1, rgba(shade(0.45), 1));
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Land dots, bucketed by brightness so each bucket is one path.
        const rot = view.rotation();
        const pts = this.dots();
        const dotR = Math.max(0.7, r * 0.0105);
        const buckets = 5;
        const paths: Path2D[] = Array.from({ length: buckets }, () => new Path2D());
        const v: [number, number, number] = [0, 0, 0];
        for (let i = 0; i < pts.length; i += 3) {
            rotate(pts[i], pts[i + 1], pts[i + 2], rot, v);
            if (v[2] <= 0.02) continue;
            const lit = Math.max(0, v[0] * LIGHT[0] + v[1] * LIGHT[1] + v[2] * LIGHT[2]);
            const k = Math.min(buckets - 1, Math.floor((1 - diffuse + diffuse * lit) * buckets * 0.999));
            const p = paths[k];
            const px = cx + v[0] * r;
            const py = cy - v[1] * r;
            p.moveTo(px + dotR, py);
            p.arc(px, py, dotR * (0.55 + 0.45 * v[2]), 0, Math.PI * 2);
        }
        for (let k = 0; k < buckets; k++) {
            ctx.fillStyle = rgba(dot, 0.3 + (0.7 * (k + 1)) / buckets);
            ctx.fill(paths[k]);
        }

        // Markers with a pulsing ring.
        const t = this.pulse;
        this.markers().forEach((m, i) => {
            const u = toVec(m.location[0], m.location[1]);
            rotate(u[0], u[1], u[2], rot, v);
            if (v[2] <= 0.05) return;
            const px = cx + v[0] * r;
            const py = cy - v[1] * r;
            const size = Math.max(2, (m.size ?? 0.05) * r * 0.35 + r * 0.012) * v[2];
            const ph = (t * 0.6 + i * 0.37) % 1;
            ctx.strokeStyle = rgba(marker, (1 - ph) * 0.6 * v[2]);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(px, py, size * (1 + ph * 2.4), 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = rgba(marker, 0.95);
            ctx.beginPath();
            ctx.arc(px, py, size, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
