import { afterNextRender, DestroyRef, effect, inject, Injector, NgZone, runInInjectionContext, signal, Signal, WritableSignal } from '@angular/core';
import { GpuCanvas, GpuFrame } from './gpu-canvas';
import { ShaderCanvas, UniformValue } from './shader-canvas';

/**
 * One effect, two sources. WebGPU runs `wgsl`; `glsl` is the WebGL2 fallback and the ONLY
 * thing to delete the day WebGPU is everywhere (then drop `shader-canvas.ts` and the `glsl` fields).
 *
 * `uniforms` lists the user uniform names in order. Both sources read them the same way:
 *  - WGSL: `u.user[i]` (each uniform owns one vec4f slot; use `.x`, `.xy`, `.xyz`).
 *  - GLSL: declare `uniform float|vec2|vec3|vec4 <name>;` with the same name.
 * Built-ins: time, resolution, pointer (see `wgslPrelude`, and `uTime`, `uResolution`, `uPointer` in GLSL).
 */
export interface FxShader {
    /** Fragment body in WGSL: define `fn effect(uv: vec2f) -> vec4f` (premultiplied color). Prelude is added. */
    wgsl: string;
    /** Fragment body in GLSL ES 3.00 (same contract as `ShaderCanvas`). */
    glsl: string;
    /** User uniform names, in slot order. */
    uniforms: readonly string[];
    /**
     * Set when the shader reads the one data texture (`FxCanvas.setTexture`, single channel, values 0..1).
     * WGSL: `textureLoad(dataTex, vec2i(x, y), 0).r`. GLSL: `uniform sampler2D uData;` and `texelFetch(uData, ivec2(x, y), 0).r`.
     */
    texture?: boolean;
}

export interface FxOptions {
    maxPixelRatio?: number;
    scale?: number;
    autoPause?: boolean;
    freeze?: boolean;
    /** Force a backend, mainly for tests. Default 'auto' (WebGPU first). */
    backend?: 'auto' | 'webgpu' | 'webgl2';
}

export type FxBackend = 'webgpu' | 'webgl2' | 'none';

/** WGSL header: uniform struct, fullscreen vertex, and the fragment entry that calls `effect(uv)`. */
export function wgslPrelude(slots: number, texture = false): string {
    return `
struct U { tr: vec4f, pointer: vec4f, user: array<vec4f, ${Math.max(1, slots)}> };
@group(0) @binding(0) var<uniform> u: U;${texture ? '\n@group(0) @binding(1) var dataTex: texture_2d<f32>;' : ''}
struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> VOut {
    let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
    var o: VOut; o.uv = p; o.pos = vec4f(p * 2.0 - 1.0, 0.0, 1.0); return o;
}
fn uTime() -> f32 { return u.tr.x; }
fn uResolution() -> vec2f { return u.tr.yz; }
fn uPointer() -> vec2f { return u.pointer.xy; }
`;
}

const WGSL_FS = `@fragment fn fs(in: VOut) -> @location(0) vec4f { return effect(in.uv); }`;

/**
 * Backend-agnostic full-screen shader canvas: WebGPU when available, WebGL2 otherwise.
 * Create with `useFx()` inside a component.
 */
export class FxCanvas {
    backend: FxBackend = 'none';
    private gl?: ShaderCanvas;
    private gpu?: GpuCanvas;
    private readonly slots: Float32Array;
    private readonly values = new Map<string, UniformValue>();
    private readonly pointer = [0.5, 0.5];
    private readonly pointerTarget = [0.5, 0.5];
    private pointerSmoothing = 0;
    /** Called before each frame with the frame delta in seconds (not called when frozen). */
    onFrame: ((dt: number) => void) | null = null;
    private readonly cleanups: Array<() => void> = [];
    private buffer?: GPUBuffer;
    private pipeline?: GPURenderPipeline;
    private bind?: GPUBindGroup;
    private gpuTexture?: GPUTexture;
    private tex?: { width: number; height: number; data: Uint8Array };
    private drawing = false;
    private disposed = false;

    constructor(
        private readonly canvas: HTMLCanvasElement,
        private readonly shader: FxShader,
        private readonly opts: FxOptions = {}
    ) {
        this.slots = new Float32Array(8 + 4 * Math.max(1, shader.uniforms.length));
    }

    /** The canvas in use. It changes when WebGPU fails and a fresh canvas is needed for WebGL2. */
    get element(): HTMLCanvasElement {
        return this.canvas;
    }

    get isDisposed(): boolean {
        return this.disposed;
    }

    async start(): Promise<FxBackend> {
        const want = this.opts.backend ?? 'auto';
        if (want !== 'webgl2') {
            const gpu = new GpuCanvas(this.canvas, this.opts);
            if (await gpu.init()) {
                if (this.disposed) {
                    gpu.dispose();
                    return 'none';
                }
                try {
                    await this.initGpu(gpu);
                    return (this.backend = 'webgpu');
                } catch (e) {
                    console.error('[optimus-ui effects]', e);
                    this.gpu = undefined;
                    this.buffer = undefined;
                }
            }
            gpu.dispose();
            // The failed WebGPU attempt may have locked the canvas context type; use a fresh canvas.
            if (want === 'webgpu') return 'none';
            const fresh = this.canvas.cloneNode(false) as HTMLCanvasElement;
            this.canvas.replaceWith(fresh);
            (this as unknown as { canvas: HTMLCanvasElement }).canvas = fresh;
        }
        if (this.disposed) return 'none';
        const gl = new ShaderCanvas(this.canvas, { fragment: this.shader.glsl, ...this.opts });
        if (!gl.ready) {
            gl.dispose();
            return 'none';
        }
        this.gl = gl;
        this.values.forEach((v, k) => gl.set(k, v));
        if (this.tex) gl.setTexture(this.tex.width, this.tex.height, this.tex.data);
        gl.pointer[0] = this.pointer[0];
        gl.pointer[1] = this.pointer[1];
        gl.onFrame = (dt) => this.step(dt);
        gl.play();
        return (this.backend = 'webgl2');
    }

    private async initGpu(gpu: GpuCanvas): Promise<void> {
        const d = gpu.device;
        d.pushErrorScope('validation');
        const code = wgslPrelude(this.shader.uniforms.length, !!this.shader.texture) + this.shader.wgsl + WGSL_FS;
        const module = d.createShaderModule({ code });
        const pipeline = d.createRenderPipeline({
            layout: 'auto',
            vertex: { module, entryPoint: 'vs' },
            fragment: { module, entryPoint: 'fs', targets: [{ format: gpu.format, blend: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] }
        });
        const buffer = d.createBuffer({ size: this.slots.byteLength, usage: 0x40 | 0x08 /* UNIFORM | COPY_DST */ });
        const bad = await d.popErrorScope();
        if (bad) throw new Error(bad.message);
        if (this.disposed) throw new Error('disposed');
        this.gpu = gpu;
        this.pipeline = pipeline;
        this.buffer = buffer;
        this.bindGpu();
        this.values.forEach((v, k) => this.pack(k, v));
        gpu.onFrame = (f) => this.draw(f);
        gpu.play();
    }

    /** (Re)build the bind group, and the data texture when the shader uses one. */
    private bindGpu(): void {
        const d = this.gpu!.device;
        const entries: GPUBindGroupEntry[] = [{ binding: 0, resource: { buffer: this.buffer! } }];
        if (this.shader.texture) {
            const t = this.tex ?? { width: 1, height: 1, data: new Uint8Array(1) };
            this.gpuTexture?.destroy();
            this.gpuTexture = d.createTexture({ size: [t.width, t.height], format: 'r8unorm', usage: 0x04 | 0x02 /* TEXTURE_BINDING | COPY_DST */ });
            d.queue.writeTexture({ texture: this.gpuTexture }, t.data as Uint8Array<ArrayBuffer>, { bytesPerRow: t.width }, [t.width, t.height]);
            entries.push({ binding: 1, resource: this.gpuTexture.createView() });
        }
        this.bind = d.createBindGroup({ layout: this.pipeline!.getBindGroupLayout(0), entries });
    }

    private pack(name: string, v: UniformValue): void {
        const i = this.shader.uniforms.indexOf(name);
        if (i < 0) return;
        const o = 8 + i * 4;
        if (typeof v === 'number') this.slots[o] = v;
        else for (let k = 0; k < Math.min(4, v.length); k++) this.slots[o + k] = v[k];
    }

    private step(dt: number): void {
        if (this.pointerSmoothing > 0) {
            const k = 1 - Math.exp(-dt / this.pointerSmoothing);
            this.pointer[0] += (this.pointerTarget[0] - this.pointer[0]) * k;
            this.pointer[1] += (this.pointerTarget[1] - this.pointer[1]) * k;
            if (this.gl) {
                this.gl.pointer[0] = this.pointer[0];
                this.gl.pointer[1] = this.pointer[1];
            }
        }
        this.onFrame?.(dt);
    }

    private draw(f: GpuFrame): void {
        this.drawing = true;
        try {
            this.step(f.dt);
        } finally {
            this.drawing = false;
        }
        const s = this.slots;
        s[0] = f.time;
        s[1] = f.width;
        s[2] = f.height;
        s[4] = this.pointer[0];
        s[5] = this.pointer[1];
        f.device.queue.writeBuffer(this.buffer!, 0, s);
        const pass = f.encoder.beginRenderPass({ colorAttachments: [{ view: f.view, clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }] });
        pass.setPipeline(this.pipeline!);
        pass.setBindGroup(0, this.bind!);
        pass.draw(3);
        pass.end();
    }

    /** Set a user uniform by name (number, or array of 2 to 4). */
    set(name: string, value: UniformValue): void {
        this.values.set(name, value);
        this.gl?.set(name, value);
        if (this.gpu) {
            this.pack(name, value);
            // A static image (paused, off screen, reduced motion) must follow input changes.
            if (!this.drawing) this.gpu.invalidate();
        }
    }

    /**
     * Set the one data texture (see `FxShader.texture`): single channel, `width * height` bytes, row 0 first.
     */
    setTexture(width: number, height: number, data: Uint8Array): void {
        this.tex = { width, height, data };
        this.gl?.setTexture(width, height, data);
        if (this.gpu) {
            this.bindGpu();
            this.gpu.invalidate();
        }
    }

    setSpeed(speed: number): void {
        this.gl?.setSpeed(speed);
        this.gpu?.setSpeed(speed);
    }

    /** Static image (true) or running loop (false). Reduced motion keeps it static either way. */
    setFreeze(on: boolean): void {
        this.gl?.setFreeze(on);
        this.gpu?.setFreeze(on);
    }

    /** Pointer over `target`, 0..1, origin bottom-left. `smoothing` is a time constant in seconds (0 = instant). */
    trackPointer(target: HTMLElement = this.canvas, smoothing = 0): void {
        this.pointerSmoothing = smoothing;
        const move = (e: PointerEvent) => {
            const r = target.getBoundingClientRect();
            this.pointerTarget[0] = (e.clientX - r.left) / Math.max(1, r.width);
            this.pointerTarget[1] = 1 - (e.clientY - r.top) / Math.max(1, r.height);
            if (smoothing <= 0) {
                this.pointer[0] = this.pointerTarget[0];
                this.pointer[1] = this.pointerTarget[1];
                if (this.gl) {
                    this.gl.pointer[0] = this.pointer[0];
                    this.gl.pointer[1] = this.pointer[1];
                }
            }
        };
        target.addEventListener('pointermove', move, { passive: true });
        this.cleanups.push(() => target.removeEventListener('pointermove', move));
    }

    dispose(): void {
        this.disposed = true;
        this.cleanups.forEach((c) => c());
        this.gl?.dispose();
        this.gpu?.dispose();
        this.gpuTexture?.destroy();
    }
}

/**
 * Bind an `FxCanvas` to the component lifetime (injection context). Returns a signal that holds
 * the instance once the backend is chosen, so an `effect` can push inputs into it.
 */
export function useFx(canvas: () => HTMLCanvasElement | undefined, shader: FxShader, options: () => FxOptions = () => ({}), setup?: (fx: FxCanvas) => void, onNone?: (fx: FxCanvas) => void): Signal<FxCanvas | undefined> {
    const zone = inject(NgZone);
    const state = signal<FxCanvas | undefined>(undefined);
    let current: FxCanvas | undefined;
    inject(DestroyRef).onDestroy(() => current?.dispose());
    afterNextRender(() => {
        const el = canvas();
        if (!el) return;
        zone.runOutsideAngular(async () => {
            const fx = (current = new FxCanvas(el, shader, options()));
            let backend: FxBackend = 'none';
            try {
                setup?.(fx);
                backend = await fx.start();
            } catch (e) {
                console.error('[optimus-ui effects]', e);
            }
            if (fx.isDisposed) return;
            if (backend !== 'none') state.set(fx);
            else onNone?.(fx);
        });
    });
    return state.asReadonly();
}

/** Backend of an effect that ends in a Canvas2D implementation. `pending` until the first decision. */
export type FxChainBackend = 'pending' | 'webgpu' | 'webgl2' | 'canvas2d';

export interface FxChainConfig {
    /** The canvas the GPU backends draw on. */
    canvas: () => HTMLCanvasElement | undefined;
    shader: FxShader;
    options?: () => FxOptions;
    /** Called before the backend starts: set the first uniforms and hooks here. */
    setup?: (fx: FxCanvas) => void;
    /** Mirrors the active backend. The template shows the Canvas2D element when it is `canvas2d`. */
    backend: WritableSignal<FxChainBackend>;
    /**
     * Start the Canvas2D implementation (WebGPU and WebGL2 both unavailable or failed). Runs in the
     * injection context, so it can call `useCanvasLoop`.
     */
    fallback: () => void;
}

/**
 * The full backend chain: WebGPU, then WebGL2, then the Canvas2D `fallback`. The GPU canvas is
 * hidden when the chain ends in Canvas2D (it may be a clone, so it is not bound in the template).
 * Call in an injection context. Returns the `FxCanvas` once a GPU backend runs.
 */
export function useFxChain(cfg: FxChainConfig): Signal<FxCanvas | undefined> {
    const zone = inject(NgZone);
    const injector = inject(Injector);
    const fx = useFx(cfg.canvas, cfg.shader, cfg.options, cfg.setup, (dead) => {
        dead.element.hidden = true;
        zone.run(() => {
            cfg.backend.set('canvas2d');
            runInInjectionContext(injector, cfg.fallback);
        });
    });
    effect(() => {
        const f = fx();
        if (f) cfg.backend.set(f.backend as FxChainBackend);
    });
    return fx;
}
