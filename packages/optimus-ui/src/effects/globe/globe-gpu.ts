import { GpuCanvas, hasWebGpu, uniformBuffer } from '@openng/optimus-ui/effects/core';
import { MASK_HEIGHT, MASK_WIDTH } from './globe-math';
import { buildLandTexture, DATA_FLOATS, SphereFrame, usedSlots } from './globe-pack';
import { SPHERE_WGSL } from './globe-sphere.shader';

/** Writes one frame into the data block and returns the number of arcs (see `globe-pack.ts`). */
export type SphereFill = (frame: SphereFrame, data: Float32Array) => number;

/** A running sphere renderer. Both GPU backends return this. */
export interface SphereRenderer {
    /** Draw one frame now (dt = 0). Use it when the loop is paused, or after a change. */
    redraw(): void;
    dispose(): void;
}

export interface SphereOptions {
    maxPixelRatio?: number;
    fill: SphereFill;
}

/** GPUTextureUsage.TEXTURE_BINDING | COPY_DST, inlined because the global is not in the DOM typings. */
const TEX_USAGE = 0x04 | 0x02;

/**
 * WebGPU sphere renderer: one render pipeline, one full-screen triangle, one uniform block and the land texture.
 * Resolves to `undefined` when WebGPU is missing, the device fails or the shader does not compile, so the caller
 * can try WebGL2. The loop, resize, off-screen pause and reduced motion come from `GpuCanvas`.
 */
export async function startGpuSphere(canvas: HTMLCanvasElement, options: SphereOptions): Promise<SphereRenderer | undefined> {
    if (!hasWebGpu()) return undefined;
    const g = new GpuCanvas(canvas, { maxPixelRatio: options.maxPixelRatio ?? 2 });
    if (!(await g.init())) {
        g.dispose();
        return undefined;
    }
    const device = g.device;
    try {
        device.pushErrorScope('validation');
        const module = device.createShaderModule({ code: SPHERE_WGSL });
        const pipeline = device.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format: g.format }] } });
        const ubo = uniformBuffer(device, DATA_FLOATS * 4);
        const land = device.createTexture({ size: [MASK_WIDTH, MASK_HEIGHT], format: 'r8unorm', usage: TEX_USAGE });
        device.queue.writeTexture({ texture: land }, buildLandTexture() as Uint8Array<ArrayBuffer>, { bytesPerRow: MASK_WIDTH }, [MASK_WIDTH, MASK_HEIGHT]);
        const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'clamp-to-edge' });
        const bind = device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: ubo } },
                { binding: 1, resource: land.createView() },
                { binding: 2, resource: sampler }
            ]
        });
        const bad = await device.popErrorScope();
        if (bad) throw new Error(bad.message);

        const data = new Float32Array(DATA_FLOATS);
        const draw = (encoder: GPUCommandEncoder, view: GPUTextureView, f: SphereFrame) => {
            const arcs = options.fill(f, data);
            device.queue.writeBuffer(ubo, 0, data as Float32Array<ArrayBuffer>, 0, usedSlots(arcs) * 4);
            const pass = encoder.beginRenderPass({ colorAttachments: [{ view, clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }] });
            pass.setPipeline(pipeline);
            pass.setBindGroup(0, bind);
            pass.draw(3);
            pass.end();
        };
        const dprOf = (width: number) => width / Math.max(1, canvas.clientWidth);
        g.onFrame = (f) => draw(f.encoder, f.view, { time: f.time, dt: f.dt, width: f.width, height: f.height, dpr: dprOf(f.width) });
        g.play();
        return {
            redraw: () => {
                // The same context object comes back for the same canvas, so a frame can be drawn outside the loop.
                const ctx = canvas.getContext('webgpu') as GPUCanvasContext | null;
                if (!ctx || g.width === 0) return;
                const encoder = device.createCommandEncoder();
                draw(encoder, ctx.getCurrentTexture().createView(), { time: 0, dt: 0, width: g.width, height: g.height, dpr: dprOf(g.width) });
                device.queue.submit([encoder.finish()]);
            },
            dispose: () => g.dispose()
        };
    } catch (e) {
        console.error('[optimus-ui effects] WebGPU globe failed, falling back.', e);
        g.dispose();
        return undefined;
    }
}
