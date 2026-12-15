// GPUBufferUsage flag values, inlined because the global is not in the DOM typings.
const BUF_COPY_DST = 0x08;
const BUF_UNIFORM = 0x40;
const BUF_STORAGE = 0x80;

/** Storage buffer (read/write from compute, readable from render). Pass a size in bytes or initial data. */
export function storageBuffer(device: GPUDevice, data: number | ArrayBufferView, extraUsage = 0): GPUBuffer {
    const size = typeof data === 'number' ? data : data.byteLength;
    const buffer = device.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4), usage: BUF_STORAGE | BUF_COPY_DST | extraUsage });
    if (typeof data !== 'number') device.queue.writeBuffer(buffer, 0, data as unknown as BufferSource);
    return buffer;
}

/** Uniform buffer of `size` bytes (rounded up to 16). Update it with `device.queue.writeBuffer`. */
export function uniformBuffer(device: GPUDevice, size: number): GPUBuffer {
    return device.createBuffer({ size: Math.ceil(size / 16) * 16, usage: BUF_UNIFORM | BUF_COPY_DST });
}

/** Compute pipeline from a WGSL module with automatic bind group layout. */
export function computePipeline(device: GPUDevice, code: string, entryPoint = 'main'): GPUComputePipeline {
    return device.createComputePipeline({ layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint } });
}

/** Bind group for group 0 of a pipeline; `resources[i]` is bound at `@binding(i)`. */
export function bindBuffers(device: GPUDevice, pipeline: GPUComputePipeline | GPURenderPipeline, resources: GPUBuffer[]): GPUBindGroup {
    return device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: resources.map((buffer, binding) => ({ binding, resource: { buffer } })) });
}

/** Max invocations per dispatch dimension handled by `dispatchCompute` (65535 groups of 64). */
export const MAX_COMPUTE_ITEMS = 65535 * 64;

/** Record one compute pass over `count` items. The WGSL entry point must use `@workgroup_size(64)`. */
export function dispatchCompute(encoder: GPUCommandEncoder, pipeline: GPUComputePipeline, bindGroup: GPUBindGroup, count: number, workgroupSize = 64): void {
    if (count <= 0) return;
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(Math.min(65535, Math.ceil(count / workgroupSize)));
    pass.end();
}
