import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, NgZone, runInInjectionContext, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { remap, PARTICLES_COMPUTE_WGSL, PARTICLES_RENDER_WGSL, seedParticles } from './particles.logic';
import { bindBuffers, computePipeline, dispatchCompute, GpuCanvas, hasWebGpu, MAX_COMPUTE_ITEMS, resolveCssColor, Rgb, storageBuffer, uniformBuffer, useCanvasLoop } from '@openng/optimus-ui/effects/core';
import type { ParticlesPassThrough } from '@openng/optimus-ui/types/particles';
import { ParticlesStyle } from './style/particlesstyle';

const PARTICLES_INSTANCE = new InjectionToken<Particles>('PARTICLES_INSTANCE');

export type ParticlesBackend = 'pending' | 'webgpu' | 'canvas2d';

/** Struct-of-arrays particle store. */
class Field {
    n = 0;
    x = new Float32Array(0);
    y = new Float32Array(0);
    dx = new Float32Array(0);
    dy = new Float32Array(0);
    size = new Float32Array(0);
    alpha = new Float32Array(0);
    target = new Float32Array(0);
    magnet = new Float32Array(0);
    ox = new Float32Array(0);
    oy = new Float32Array(0);

    alloc(n: number): void {
        this.n = n;
        for (const k of ['x', 'y', 'dx', 'dy', 'size', 'alpha', 'target', 'magnet', 'ox', 'oy'] as const) this[k] = new Float32Array(n);
    }

    spawn(i: number, w: number, h: number, baseSize: number): void {
        this.x[i] = Math.random() * w;
        this.y[i] = Math.random() * h;
        this.dx[i] = (Math.random() - 0.5) * 0.1;
        this.dy[i] = (Math.random() - 0.5) * 0.1;
        this.size[i] = Math.floor(Math.random() * 2) + baseSize;
        this.alpha[i] = 0;
        this.target[i] = Math.round((Math.random() * 0.6 + 0.1) * 10) / 10;
        this.magnet[i] = 0.1 + Math.random() * 4;
        this.ox[i] = this.oy[i] = 0;
    }
}

/**
 * Floating particles with pointer parallax. WebGPU first: state lives in a storage buffer, a compute
 * shader updates it every frame and one instanced draw renders it (100k+ particles). Falls back to Canvas2D
 * (typed arrays, one rAF loop). DPR capped at 2, paused off screen, one static frame for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-particles',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #gpu [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true" [hidden]="backend() === 'canvas2d'"></canvas
        ><canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true" [hidden]="backend() !== 'canvas2d'"></canvas><ng-content />`,
    host: { '[class]': "cx('root')", '[style.--pt-color]': 'color()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [ParticlesStyle, { provide: PARTICLES_INSTANCE, useExisting: Particles }, { provide: PARENT_INSTANCE, useExisting: Particles }]
})
export class Particles extends BaseComponent<ParticlesPassThrough> {
    componentName = 'Particles';

    $pcParticles: Particles | undefined = inject(PARTICLES_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(ParticlesStyle);

    /**
     * Number of particles.
     * @group Props
     */
    readonly quantity = input(100);
    /**
     * Base radius in px.
     * @group Props
     */
    readonly size = input(0.4);
    /**
     * Particle color, any CSS color. Defaults to the `--p-particles-particle-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * How strongly the pointer pulls particles (higher is weaker).
     * @group Props
     */
    readonly staticity = input(50);
    /**
     * Easing of the pointer pull (higher is slower).
     * @group Props
     */
    readonly ease = input(50);
    /**
     * Drift speed multiplier.
     * @group Props
     */
    readonly speed = input(1);
    /**
     * Constant horizontal velocity.
     * @group Props
     */
    readonly vx = input(0);
    /**
     * Constant vertical velocity.
     * @group Props
     */
    readonly vy = input(0);

    /**
     * Active backend: `pending` until the first decision, then `webgpu` or `canvas2d`.
     * @group Props
     */
    readonly backend = signal<ParticlesBackend>('pending');
    /**
     * Force the Canvas2D implementation even when WebGPU is available.
     * @group Props
     */
    readonly forceCanvas2d = input(false);

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private readonly gpuCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    private readonly zone = inject(NgZone);
    private readonly f = new Field();
    private mx = 0;
    private my = 0;
    /** Bumped when the page theme changes, so the token color is read again. */
    private readonly themeVersion = signal(0);
    private rgb: Rgb = [0.61, 0.61, 0.61];
    private fill = 'rgb(156 156 156)';

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        let gpu: GpuCanvas | undefined;
        let dead = false;
        destroyRef.onDestroy(() => ((dead = true), gpu?.dispose()));
        effect(() => {
            if (!this.themeVersion()) return;
            this.color();
            const host = this.el.nativeElement as HTMLElement;
            this.rgb = resolveCssColor(host, getComputedStyle(host).getPropertyValue('--pt-color'), this.rgb);
            this.fill = `rgb(${this.rgb.map((c) => Math.round(c * 255)).join(' ')})`;
        });
        afterNextRender(() => {
            const observer = new MutationObserver(() => this.themeVersion.update((v) => v + 1));
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
            destroyRef.onDestroy(() => observer.disconnect());
            this.themeVersion.update((v) => v + 1);
            if (!hasWebGpu() || this.forceCanvas2d()) return this.fallback();
            this.zone.runOutsideAngular(async () => {
                const g = (gpu = new GpuCanvas(this.gpuCanvas().nativeElement, { maxPixelRatio: 2 }));
                if (!(await g.init()) || dead) return dead ? undefined : this.fallback();
                try {
                    await this.startGpu(g);
                    this.zone.run(() => this.backend.set('webgpu'));
                } catch {
                    g.dispose();
                    this.fallback();
                }
            });
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }

    private fallback(): void {
        this.zone.run(() => this.backend.set('canvas2d'));
        runInInjectionContext(this.injector, () => this.startCanvas2d());
    }

    /** WebGPU path: storage buffer + compute update + one instanced draw. */
    private async startGpu(g: GpuCanvas): Promise<void> {
        const { device, canvas } = g;
        device.pushErrorScope('validation');
        const host = canvas.parentElement ?? canvas;
        const module = (code: string) => device.createShaderModule({ code });
        const update = computePipeline(device, PARTICLES_COMPUTE_WGSL);
        const draw = device.createRenderPipeline({
            layout: 'auto',
            vertex: { module: module(PARTICLES_RENDER_WGSL), entryPoint: 'vs' },
            fragment: {
                module: module(PARTICLES_RENDER_WGSL),
                entryPoint: 'fs',
                targets: [{ format: g.format, blend: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }]
            },
            primitive: { topology: 'triangle-list' }
        });
        const bad = await device.popErrorScope();
        if (bad) throw new Error(bad.message);
        const ubo = uniformBuffer(device, 80);
        const u = new Float32Array(20);
        const u32 = new Uint32Array(u.buffer);
        let state: GPUBuffer | undefined;
        let groups: [GPUBindGroup, GPUBindGroup] | undefined;
        let n = -1;
        let cw = 0;
        let ch = 0;
        let frameNo = 0;
        const alloc = (q: number, w: number, h: number) => {
            state?.destroy();
            n = q;
            cw = w;
            ch = h;
            state = storageBuffer(device, seedParticles(q, w, h, this.size()));
            groups = [bindBuffers(device, update, [ubo, state]), bindBuffers(device, draw, [ubo, state])];
        };
        const move = (e: PointerEvent) => {
            const r = canvas.getBoundingClientRect();
            this.mx = e.clientX - r.left - r.width / 2;
            this.my = e.clientY - r.top - r.height / 2;
        };
        host.addEventListener('pointermove', move, { passive: true });
        g.addCleanup(() => {
            host.removeEventListener('pointermove', move);
            state?.destroy();
            ubo.destroy();
        });

        g.onFrame = ({ encoder, view, dt }) => {
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            const q = Math.min(MAX_COMPUTE_ITEMS, Math.max(0, Math.floor(this.quantity())));
            if (q !== n || w !== cw || h !== ch) alloc(q, w, h);
            const k = dt * 60;
            const c = this.rgb;
            u.set([w, h, k, this.staticity(), this.ease(), this.speed(), this.vx(), this.vy(), this.mx, this.my, this.size()]);
            u32[11] = frameNo++;
            u.set([c[0], c[1], c[2], 1], 12);
            u32[16] = q;
            u[17] = dt === 0 ? 1 : 0;
            device.queue.writeBuffer(ubo, 0, u);
            dispatchCompute(encoder, update, groups![0], q);
            const pass = encoder.beginRenderPass({ colorAttachments: [{ view, clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }] });
            pass.setPipeline(draw);
            pass.setBindGroup(0, groups![1]);
            pass.draw(6, q);
            pass.end();
        };
        g.play();
    }

    private startCanvas2d(): void {
        useCanvasLoop({
            canvas: () => this.canvas().nativeElement,
            resize: (w, h) => this.seed(w, h),
            pointer: (x, y) => {
                const el = this.canvas().nativeElement;
                if (x === null || y === null) return;
                this.mx = x - el.clientWidth / 2;
                this.my = y - el.clientHeight / 2;
            },
            draw: ({ ctx, width: w, height: h, dt }) => {
                const f = this.f;
                const q = Math.max(0, Math.floor(this.quantity()));
                if (f.n !== q) this.seed(w, h);
                const k = dt * 60;
                const st = this.staticity();
                const ease = this.ease();
                const sp = this.speed();
                const vx = this.vx();
                const vy = this.vy();
                ctx.clearRect(0, 0, w, h);
                ctx.fillStyle = this.fill;
                for (let i = 0; i < f.n; i++) {
                    const s = f.size[i];
                    const edge = Math.min(f.x[i] + f.ox[i] - s, w - f.x[i] - f.ox[i] - s, f.y[i] + f.oy[i] - s, h - f.y[i] - f.oy[i] - s);
                    const r = remap(edge, 0, 20, 0, 1);
                    if (r > 1) f.alpha[i] = Math.min(f.target[i], f.alpha[i] + 0.02 * Math.max(k, 1));
                    else f.alpha[i] = f.target[i] * r;
                    f.x[i] += (f.dx[i] + vx) * sp * k;
                    f.y[i] += (f.dy[i] + vy) * sp * k;
                    const e = Math.max(1, ease / Math.max(k, 1));
                    f.ox[i] += (this.mx / (st / f.magnet[i]) - f.ox[i]) / e;
                    f.oy[i] += (this.my / (st / f.magnet[i]) - f.oy[i]) / e;
                    ctx.globalAlpha = f.alpha[i];
                    ctx.beginPath();
                    ctx.arc(f.x[i] + f.ox[i], f.y[i] + f.oy[i], s, 0, Math.PI * 2);
                    ctx.fill();
                    if (f.x[i] < -s || f.x[i] > w + s || f.y[i] < -s || f.y[i] > h + s) f.spawn(i, w, h, this.size());
                }
                ctx.globalAlpha = 1;
            }
        });
    }

    private seed(w: number, h: number): void {
        const n = Math.max(0, Math.floor(this.quantity()));
        this.f.alloc(n);
        for (let i = 0; i < n; i++) this.f.spawn(i, w, h, this.size());
    }
}
