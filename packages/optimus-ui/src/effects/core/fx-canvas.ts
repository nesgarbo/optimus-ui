import { afterNextRender, DestroyRef, inject, NgZone, signal, Signal } from '@angular/core';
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
export function wgslPrelude(slots: number): string {
    return `
struct U { tr: vec4f, pointer: vec4f, user: array<vec4f, ${Math.max(1, slots)}> };
@group(0) @binding(0) var<uniform> u: U;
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
    private disposed = false;

    constructor(
        private readonly canvas: HTMLCanvasElement,
        private readonly shader: FxShader,
        private readonly opts: FxOptions = {}
    ) {
        this.slots = new Float32Array(8 + 4 * Math.max(1, shader.uniforms.length));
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
                this.initGpu(gpu);
                return (this.backend = 'webgpu');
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
        if (!gl.ready) return 'none';
        this.gl = gl;
        this.values.forEach((v, k) => gl.set(k, v));
        gl.pointer[0] = this.pointer[0];
        gl.pointer[1] = this.pointer[1];
        gl.onFrame = (dt) => this.step(dt);
        gl.play();
        return (this.backend = 'webgl2');
    }

    private initGpu(gpu: GpuCanvas): void {
        this.gpu = gpu;
        const d = gpu.device;
        const code = wgslPrelude(this.shader.uniforms.length) + this.shader.wgsl + WGSL_FS;
        const module = d.createShaderModule({ code });
        this.pipeline = d.createRenderPipeline({
            layout: 'auto',
            vertex: { module, entryPoint: 'vs' },
            fragment: { module, entryPoint: 'fs', targets: [{ format: gpu.format, blend: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] }
        });
        this.buffer = d.createBuffer({ size: this.slots.byteLength, usage: 0x40 | 0x08 /* UNIFORM | COPY_DST */ });
        this.bind = d.createBindGroup({ layout: this.pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.buffer } }] });
        this.values.forEach((v, k) => this.pack(k, v));
        gpu.onFrame = (f) => this.draw(f);
        gpu.play();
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
        this.step(f.dt);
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
        if (this.gpu) this.pack(name, value);
    }

    setSpeed(speed: number): void {
        this.gl?.setSpeed(speed);
        this.gpu?.setSpeed(speed);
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
    }
}

/**
 * Bind an `FxCanvas` to the component lifetime (injection context). Returns a signal that holds
 * the instance once the backend is chosen, so an `effect` can push inputs into it.
 */
export function useFx(canvas: () => HTMLCanvasElement | undefined, shader: FxShader, options: () => FxOptions = () => ({}), setup?: (fx: FxCanvas) => void): Signal<FxCanvas | undefined> {
    const zone = inject(NgZone);
    const state = signal<FxCanvas | undefined>(undefined);
    let current: FxCanvas | undefined;
    inject(DestroyRef).onDestroy(() => current?.dispose());
    afterNextRender(() => {
        const el = canvas();
        if (!el) return;
        zone.runOutsideAngular(async () => {
            const fx = (current = new FxCanvas(el, shader, options()));
            setup?.(fx);
            if ((await fx.start()) !== 'none') state.set(fx);
        });
    });
    return state.asReadonly();
}
