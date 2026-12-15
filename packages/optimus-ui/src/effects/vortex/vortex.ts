import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, InjectionToken, input, NgZone, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { bindBuffers, computePipeline, dispatchCompute, GpuCanvas, hasWebGpu, prefersReducedMotion, resolveCssColor, Rgb, storageBuffer, uniformBuffer } from '@openng/optimus-ui/effects/core';

import type { VortexPassThrough } from '@openng/optimus-ui/types/vortex';
import { VortexStyle } from './style/vortexstyle';
import { resolveCssLength, resolveCssSeconds, VORTEX_MAX_WAVES, VORTEX_POINTS } from './vortex.logic';
import { VORTEX_COMPUTE_WGSL, VORTEX_POINT_BYTES, VORTEX_RENDER_WGSL, VORTEX_UNIFORM_FLOATS } from './vortex.shader';

const VORTEX_INSTANCE = new InjectionToken<Vortex>('VORTEX_INSTANCE');

let nextId = 0;

export type VortexBackend = 'pending' | 'webgpu' | 'svg';

/** Normalize a one or two color list to a gradient pair. */
export function gradientPair(colors: readonly string[]): [string, string] {
    if (colors.length < 1 || colors.length > 2) throw new Error('Gradient colors must be an array of one or two strings');
    return [colors[0], colors[1] ?? colors[0]];
}

/**
 * Swirling gradient waves. WebGPU first: a compute shader builds every wave as a ribbon each frame and one instanced
 * draw paints them. Without WebGPU it falls back to the original SVG paths animated with CSS. Pauses off screen,
 * static for reduced motion. Project content inside it; it renders above the waves.
 * @group Components
 */
@Component({
    selector: 'p-vortex',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('background')" [pBind]="ptm('background')" aria-hidden="true">
            <canvas #gpu [class]="cx('svg')" [pBind]="ptm('svg')" [class.p-vortex-animate]="visible()" [hidden]="backend() === 'svg'" [style.visibility]="backend() === 'webgpu' ? null : 'hidden'"></canvas>
            @if (backend() !== 'webgpu') {
                <svg [class]="cx('svg')" [pBind]="ptm('svg')" [class.p-vortex-animate]="visible()" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 1200" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <linearGradient [attr.id]="uid + '-g1'" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" [style.stop-color]="first()?.[0] ?? 'var(--vortex-waves-first-start)'" />
                            <stop offset="100%" [style.stop-color]="first()?.[1] ?? 'var(--vortex-waves-first-end)'" />
                        </linearGradient>
                        <linearGradient [attr.id]="uid + '-g2'" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" [style.stop-color]="second()?.[0] ?? 'var(--vortex-waves-second-start)'" />
                            <stop offset="100%" [style.stop-color]="second()?.[1] ?? 'var(--vortex-waves-second-end)'" />
                        </linearGradient>
                    </defs>
                    @for (w of waves(); track w.index) {
                        <path [class]="cx('wave')" [pBind]="ptm('wave')" [attr.d]="w.path" [attr.stroke]="'url(#' + uid + (w.index % 2 === 0 ? '-g2)' : '-g1)')" [style.animation-delay]="w.delay" />
                    }
                </svg>
            }
        </div>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>
    `,
    host: { '[class]': "cx('root')", '[style.--vortex-animation-duration]': 'animationDuration()', '[style.--vortex-waves-blur]': 'vortexBlur()', '[style.--vortex-waves-stroke]': 'strokeWidth()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [VortexStyle, { provide: VORTEX_INSTANCE, useExisting: Vortex }, { provide: PARENT_INSTANCE, useExisting: Vortex }]
})
export class Vortex extends BaseComponent<VortexPassThrough> {
    componentName = 'Vortex';

    $pcVortex: Vortex | undefined = inject(VORTEX_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(VortexStyle);

    /**
     * Duration of one wave rotation as a CSS time. Defaults to the `--p-vortex-animation-duration` design token.
     * @group Props
     */
    readonly animationDuration = input<string | undefined>(undefined);
    /**
     * Blur of the waves as a CSS length. Defaults to the `--p-vortex-waves-blur` design token.
     * @group Props
     */
    readonly vortexBlur = input<string | undefined>(undefined);
    /**
     * Stroke width of the waves as a CSS length. Defaults to the `--p-vortex-waves-stroke` design token.
     * @group Props
     */
    readonly strokeWidth = input<string | undefined>(undefined);
    /**
     * One or two CSS colors of the first gradient. Defaults to the `--p-vortex-waves-first-start|end` design tokens.
     * @group Props
     */
    readonly firstGradientColors = input<string[] | undefined>(undefined);
    /**
     * One or two CSS colors of the second gradient. Defaults to the `--p-vortex-waves-second-start|end` design tokens.
     * @group Props
     */
    readonly secondGradientColors = input<string[] | undefined>(undefined);
    /**
     * Number of waves.
     * @group Props
     */
    readonly waveAmount = input(24);

    /**
     * Active backend: `pending` until the first decision, then `webgpu` or `svg`.
     * @group Props
     */
    readonly backend = signal<VortexBackend>('pending');

    private readonly gpuCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    private readonly zone = inject(NgZone);
    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);
    private params = {
        dur: 8,
        hw: 4,
        colors: [
            [0.52, 0.2, 1],
            [0.59, 0, 0.98],
            [0, 0.28, 0.65],
            [0.52, 0.2, 1]
        ] as Rgb[]
    };

    protected readonly uid = `p-vortex-${nextId++}`;
    protected readonly visible = signal(false);
    protected readonly first = computed(() => {
        const colors = this.firstGradientColors();
        return colors ? gradientPair(colors) : undefined;
    });
    protected readonly second = computed(() => {
        const colors = this.secondGradientColors();
        return colors ? gradientPair(colors) : undefined;
    });
    protected readonly waves = computed(() => {
        const n = Math.max(1, Math.floor(this.waveAmount()));
        return Array.from({ length: n }, (_, i) => {
            const index = i + 1;
            const c = 100 + index * 20;
            return { index, path: `M0 600 C${c} ${c / 2} ${2000 - c} ${1200 - c / 2} 2000 600`, delay: `calc(-1 * var(--vortex-animation-duration) / ${n} * ${i} * 0.5)` };
        });
    });

    constructor() {
        super();
        const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroyRef = inject(DestroyRef);
        let gpu: GpuCanvas | undefined;
        let dead = false;
        destroyRef.onDestroy(() => ((dead = true), gpu?.dispose()));
        afterNextRender(() => {
            if (typeof IntersectionObserver !== 'undefined') {
                const io = new IntersectionObserver(([e]) => this.visible.set(!!e?.isIntersecting));
                io.observe(el);
                destroyRef.onDestroy(() => io.disconnect());
            }
            const observer = new MutationObserver(() => this.themeVersion.update((v) => v + 1));
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
            destroyRef.onDestroy(() => observer.disconnect());
            this.themeVersion.update((v) => v + 1);
            if (!hasWebGpu()) return this.fallback();
            this.zone.runOutsideAngular(async () => {
                const g = (gpu = new GpuCanvas(this.gpuCanvas().nativeElement, { maxPixelRatio: 2 }));
                if (!(await g.init()) || dead) return dead ? undefined : this.fallback();
                try {
                    await this.startGpu(g);
                } catch (e) {
                    console.error('[optimus-ui effects]', e);
                    g.dispose();
                    if (!dead) this.fallback();
                }
            });
        });
        effect(() => {
            if (!this.themeVersion()) return;
            const f = this.first();
            const s = this.second();
            const color = (v: string) => resolveCssColor(el, v, [1, 1, 1]);
            this.params = {
                dur: resolveCssSeconds(el, this.animationDuration() ?? 'var(--vortex-animation-duration)', 8),
                hw: Math.max(0, resolveCssLength(el, this.strokeWidth() ?? 'var(--vortex-waves-stroke)', 8)) / 2,
                colors: [color(f?.[0] ?? 'var(--vortex-waves-first-start)'), color(f?.[1] ?? 'var(--vortex-waves-first-end)'), color(s?.[0] ?? 'var(--vortex-waves-second-start)'), color(s?.[1] ?? 'var(--vortex-waves-second-end)')]
            };
        });
    }

    private fallback(): void {
        this.zone.run(() => this.backend.set('svg'));
    }

    /** WebGPU path: compute builds the ribbons, one instanced triangle strip draw paints every wave. */
    private async startGpu(g: GpuCanvas): Promise<void> {
        const { device, canvas } = g;
        device.pushErrorScope('validation');
        const module = device.createShaderModule({ code: VORTEX_RENDER_WGSL });
        const build = computePipeline(device, VORTEX_COMPUTE_WGSL);
        const draw = device.createRenderPipeline({
            layout: 'auto',
            vertex: { module, entryPoint: 'vs' },
            fragment: { module, entryPoint: 'fs', targets: [{ format: g.format, blend: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] },
            primitive: { topology: 'triangle-strip' }
        });
        const bad = await device.popErrorScope();
        if (bad) throw new Error(bad.message);
        const ubo = uniformBuffer(device, VORTEX_UNIFORM_FLOATS * 4);
        const u = new Float32Array(VORTEX_UNIFORM_FLOATS);
        const u32 = new Uint32Array(u.buffer);
        const still = prefersReducedMotion() ? 1 : 0;
        const per = VORTEX_POINTS + 1;
        let state: GPUBuffer | undefined;
        let groups: [GPUBindGroup, GPUBindGroup] | undefined;
        let n = -1;
        let shown = false;
        g.addCleanup(() => {
            state?.destroy();
            ubo.destroy();
        });

        g.onFrame = ({ encoder, view, time }) => {
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            const count = Math.min(VORTEX_MAX_WAVES, Math.max(1, Math.floor(this.waveAmount())));
            if (count !== n) {
                state?.destroy();
                n = count;
                state = storageBuffer(device, n * per * VORTEX_POINT_BYTES);
                groups = [bindBuffers(device, build, [ubo, state]), bindBuffers(device, draw, [ubo, state])];
            }
            const p = this.params;
            u.set([w, h, time, p.dur, p.hw]);
            u32[5] = n;
            u32[6] = VORTEX_POINTS;
            u[7] = still;
            u.set(p.colors[0], 8);
            u.set(p.colors[1], 12);
            u.set(p.colors[2], 16);
            u.set(p.colors[3], 20);
            u[24] = 0.6;
            device.queue.writeBuffer(ubo, 0, u);
            dispatchCompute(encoder, build, groups![0], n * per);
            const pass = encoder.beginRenderPass({ colorAttachments: [{ view, clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }] });
            pass.setPipeline(draw);
            pass.setBindGroup(0, groups![1]);
            pass.draw(per * 2, n);
            pass.end();
            // Swap the SVG for the canvas only once a frame is on it, so nothing blinks.
            if (!shown && w > 0) {
                shown = true;
                requestAnimationFrame(() => this.zone.run(() => this.backend.set('webgpu')));
            }
        };
        g.play();
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
