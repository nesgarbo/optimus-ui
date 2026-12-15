export interface GpuCanvasOptions {
    /** Max device pixel ratio. Default 2. */
    maxPixelRatio?: number;
    /** Render scale on top of the pixel ratio (0.25 to 1). Default 1. */
    scale?: number;
    /** Stop when off screen or tab hidden. Default true. */
    autoPause?: boolean;
    /** Single frame, no animation. Defaults to `prefers-reduced-motion`. */
    freeze?: boolean;
}

/** Per-frame callbacks. `encode` receives the open command encoder and the current swapchain view. */
export interface GpuFrame {
    device: GPUDevice;
    encoder: GPUCommandEncoder;
    view: GPUTextureView;
    time: number;
    dt: number;
    width: number;
    height: number;
}

/** True when the browser exposes WebGPU. Cheap, synchronous check to choose a backend. */
export function hasWebGpu(): boolean {
    return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

/**
 * Thin WebGPU runtime: adapter, device, canvas context, resize, frame loop and the same
 * auto-pause rules as `ShaderCanvas`. The effect owns its pipelines and buffers (render and
 * compute) and records them in `onFrame`. `init()` resolves to false when WebGPU is not
 * available, so the caller can fall back to `ShaderCanvas` (WebGL2).
 */
export class GpuCanvas {
    device!: GPUDevice;
    format!: GPUTextureFormat;
    width = 0;
    height = 0;
    onFrame: ((f: GpuFrame) => void) | null = null;
    private ctx!: GPUCanvasContext;
    private raf = 0;
    private last = 0;
    private elapsed = 0;
    private running = false;
    private visible = true;
    private disposed = false;
    private pending = false;
    private readonly reduced: boolean;
    private speed = 1;
    private readonly cleanups: Array<() => void> = [];
    private readonly opts: Required<GpuCanvasOptions>;

    constructor(
        readonly canvas: HTMLCanvasElement,
        options: GpuCanvasOptions = {}
    ) {
        this.reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.opts = { maxPixelRatio: 2, scale: 1, autoPause: true, freeze: this.reduced, ...options };
    }

    async init(): Promise<boolean> {
        if (!hasWebGpu()) return false;
        try {
            const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
            if (!adapter) return false;
            this.device = await adapter.requestDevice();
            const ctx = this.canvas.getContext('webgpu') as GPUCanvasContext | null;
            if (!ctx) return false;
            this.ctx = ctx;
            this.format = navigator.gpu.getPreferredCanvasFormat();
            ctx.configure({ device: this.device, format: this.format, alphaMode: 'premultiplied' });
            this.device.lost.then(() => (this.running = false));
        } catch {
            return false;
        }
        if (this.disposed) return false;
        this.observe();
        this.resize();
        return true;
    }

    private observe(): void {
        const ro = new ResizeObserver(() => {
            this.resize();
            if (!this.running) this.frame(0);
        });
        ro.observe(this.canvas);
        this.cleanups.push(() => ro.disconnect());
        if (this.opts.autoPause) {
            const io = new IntersectionObserver(([e]) => {
                this.visible = !!e?.isIntersecting;
                this.visible ? this.play() : this.pause();
            });
            io.observe(this.canvas);
            this.cleanups.push(() => io.disconnect());
            const vis = () => (document.hidden ? this.pause() : this.visible && this.play());
            document.addEventListener('visibilitychange', vis);
            this.cleanups.push(() => document.removeEventListener('visibilitychange', vis));
        }
    }

    private resize(): void {
        const dpr = Math.min(this.opts.maxPixelRatio, window.devicePixelRatio || 1) * this.opts.scale;
        this.width = this.canvas.width = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
        this.height = this.canvas.height = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    }

    /** Run `fn` on dispose, before the device is destroyed (free buffers, remove listeners). */
    addCleanup(fn: () => void): void {
        this.cleanups.push(fn);
    }

    setSpeed(speed: number): void {
        this.speed = speed;
    }

    play(): void {
        if (this.disposed || !this.device || this.running) return;
        if (this.opts.freeze) return void this.frame(0);
        this.running = true;
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick);
    }

    pause(): void {
        this.running = false;
        cancelAnimationFrame(this.raf);
    }

    /**
     * Switch between a static image and a running loop. Reduced motion always wins: it stays static.
     * A static image is redrawn once now.
     */
    setFreeze(on: boolean): void {
        this.opts.freeze = on || this.reduced;
        if (this.disposed || !this.device) return;
        this.pause();
        if (this.opts.freeze) this.frame(0);
        else if (this.visible && !document.hidden) this.play();
    }

    /** Draw one frame soon when the loop is not running (a static image must follow input changes). Coalesces calls. */
    invalidate(): void {
        if (this.running || this.pending || this.disposed || !this.device) return;
        this.pending = true;
        queueMicrotask(() => {
            this.pending = false;
            if (!this.running) this.frame(0);
        });
    }

    private tick = (now: number): void => {
        if (!this.running) return;
        const dt = Math.min(0.1, (now - this.last) / 1000);
        this.last = now;
        this.elapsed += dt * this.speed;
        this.frame(dt);
        this.raf = requestAnimationFrame(this.tick);
    };

    private frame(dt: number): void {
        if (!this.onFrame || this.disposed) return;
        const encoder = this.device.createCommandEncoder();
        this.onFrame({ device: this.device, encoder, view: this.ctx.getCurrentTexture().createView(), time: this.elapsed, dt, width: this.width, height: this.height });
        this.device.queue.submit([encoder.finish()]);
    }

    dispose(): void {
        this.disposed = true;
        this.pause();
        this.cleanups.forEach((c) => c());
        this.cleanups.length = 0;
        this.device?.destroy();
    }
}
