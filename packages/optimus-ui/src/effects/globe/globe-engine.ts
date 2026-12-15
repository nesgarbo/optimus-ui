import { afterNextRender, DestroyRef, inject, NgZone, WritableSignal } from '@angular/core';
import { startGl2Sphere } from './globe-gl2';
import { SphereFill, SphereOptions, SphereRenderer, startGpuSphere } from './globe-gpu';

/** The backend in use: `pending` until the first decision. */
export type GlobeBackend = 'pending' | 'webgpu' | 'webgl2' | 'canvas2d';

export interface GlobeRenderOptions {
    /** Canvas for WebGPU. A canvas keeps the context type of its first `getContext`, hence one canvas per backend. */
    gpuCanvas: () => HTMLCanvasElement | undefined;
    /** Canvas for WebGL2. */
    glCanvas: () => HTMLCanvasElement | undefined;
    /** The signal that tells the template which canvas to show. */
    backend: WritableSignal<GlobeBackend>;
    /** Fills the data block of one frame. Returns the number of arcs. */
    fill: SphereFill;
    /** Last resort: start the Canvas2D renderer. */
    fallback: () => void;
    maxPixelRatio?: number;
    /** Replaces the real backends. For tests. */
    starters?: {
        gpu?: (canvas: HTMLCanvasElement, options: SphereOptions) => Promise<SphereRenderer | undefined>;
        gl?: (canvas: HTMLCanvasElement, options: SphereOptions) => SphereRenderer | undefined;
    };
}

export interface GlobeRender {
    /** Draw one frame now, on the GPU backends. No-op until one has started. */
    redraw(): void;
}

/**
 * Debug switch to test the fallbacks: set `globalThis.__optimusGlobeBackend` to `'webgl2'` or `'canvas2d'` before the
 * component starts to skip the faster backends.
 */
function forcedBackend(): GlobeBackend | undefined {
    const v = (globalThis as { __optimusGlobeBackend?: unknown }).__optimusGlobeBackend;
    return v === 'webgl2' || v === 'canvas2d' ? v : undefined;
}

/**
 * Picks the backend after the first render: WebGPU (WGSL), else WebGL2 (GLSL), else Canvas2D through `fallback`.
 * Call from an injection context. Browser only, outside the Angular zone; the GPU loops pause off screen and with
 * the tab hidden, draw one static frame for reduced motion, and cap the pixel ratio.
 */
export function useGlobeRenderer(options: GlobeRenderOptions): GlobeRender {
    const zone = inject(NgZone);
    let renderer: SphereRenderer | undefined;
    let dead = false;
    inject(DestroyRef).onDestroy(() => {
        dead = true;
        renderer?.dispose();
    });
    const use = (r: SphereRenderer, backend: GlobeBackend): void => {
        renderer = r;
        zone.run(() => options.backend.set(backend));
    };
    afterNextRender(() => {
        const force = forcedBackend();
        const sphere: SphereOptions = { maxPixelRatio: options.maxPixelRatio ?? 2, fill: options.fill };
        const startGpu = options.starters?.gpu ?? startGpuSphere;
        const startGl = options.starters?.gl ?? startGl2Sphere;
        zone.runOutsideAngular(async () => {
            if (!force) {
                const gpu = options.gpuCanvas();
                const r = gpu ? await startGpu(gpu, sphere).catch(() => undefined) : undefined;
                if (dead) return r?.dispose();
                if (r) return use(r, 'webgpu');
            }
            if (force !== 'canvas2d') {
                const gl = options.glCanvas();
                const r = gl ? startGl(gl, sphere) : undefined;
                if (dead) return r?.dispose();
                if (r) return use(r, 'webgl2');
            }
            if (dead) return;
            zone.run(() => options.backend.set('canvas2d'));
            options.fallback();
        });
    });
    return { redraw: () => renderer?.redraw() };
}
