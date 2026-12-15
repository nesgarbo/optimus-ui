import { Component, ElementRef, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GlobeBackend, useGlobeRenderer } from './globe-engine';

const renderer = () => ({ redraw: vi.fn(), dispose: vi.fn() });
const startGpuSphere = vi.fn();
const startGl2Sphere = vi.fn();

@Component({ standalone: true, template: `<canvas #gpu></canvas><canvas #gl></canvas>` })
class Host {
    readonly gpuEl = viewChild.required<ElementRef<HTMLCanvasElement>>('gpu');
    readonly glEl = viewChild.required<ElementRef<HTMLCanvasElement>>('gl');
    readonly backend = signal<GlobeBackend>('pending');
    readonly fallback = vi.fn();
    readonly engine = useGlobeRenderer({
        gpuCanvas: () => this.gpuEl().nativeElement,
        glCanvas: () => this.glEl().nativeElement,
        backend: this.backend,
        fill: () => 0,
        fallback: this.fallback,
        starters: { gpu: startGpuSphere, gl: startGl2Sphere }
    });
}

async function start() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    // The chain is async: let the promises settle.
    await new Promise((r) => setTimeout(r));
    return fixture;
}

describe('useGlobeRenderer backend chain', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        startGpuSphere.mockReset();
        startGl2Sphere.mockReset();
    });

    afterEach(() => {
        delete (globalThis as { __optimusGlobeBackend?: unknown }).__optimusGlobeBackend;
    });

    it('uses WebGPU first and does not touch WebGL2', async () => {
        const gpu = renderer();
        startGpuSphere.mockResolvedValue(gpu);
        const fixture = await start();
        expect(fixture.componentInstance.backend()).toBe('webgpu');
        expect(startGl2Sphere).not.toHaveBeenCalled();
        expect(fixture.componentInstance.fallback).not.toHaveBeenCalled();
        fixture.componentInstance.engine.redraw();
        expect(gpu.redraw).toHaveBeenCalledTimes(1);
        fixture.destroy();
        expect(gpu.dispose).toHaveBeenCalled();
    });

    it('falls back to WebGL2 when WebGPU is not available', async () => {
        const gl = renderer();
        startGpuSphere.mockResolvedValue(undefined);
        startGl2Sphere.mockReturnValue(gl);
        const fixture = await start();
        expect(fixture.componentInstance.backend()).toBe('webgl2');
        expect(fixture.componentInstance.fallback).not.toHaveBeenCalled();
        fixture.componentInstance.engine.redraw();
        expect(gl.redraw).toHaveBeenCalledTimes(1);
    });

    it('falls back to WebGL2 when WebGPU throws', async () => {
        startGpuSphere.mockRejectedValue(new Error('device lost'));
        startGl2Sphere.mockReturnValue(renderer());
        const fixture = await start();
        expect(fixture.componentInstance.backend()).toBe('webgl2');
    });

    it('ends on Canvas2D when neither GPU backend starts', async () => {
        startGpuSphere.mockResolvedValue(undefined);
        startGl2Sphere.mockReturnValue(undefined);
        const fixture = await start();
        expect(fixture.componentInstance.backend()).toBe('canvas2d');
        expect(fixture.componentInstance.fallback).toHaveBeenCalledTimes(1);
        // redraw is a no-op without a GPU renderer.
        expect(() => fixture.componentInstance.engine.redraw()).not.toThrow();
    });

    it('can be forced down the chain for testing', async () => {
        (globalThis as { __optimusGlobeBackend?: unknown }).__optimusGlobeBackend = 'webgl2';
        startGl2Sphere.mockReturnValue(renderer());
        let fixture = await start();
        expect(startGpuSphere).not.toHaveBeenCalled();
        expect(fixture.componentInstance.backend()).toBe('webgl2');

        (globalThis as { __optimusGlobeBackend?: unknown }).__optimusGlobeBackend = 'canvas2d';
        startGl2Sphere.mockClear();
        fixture = await start();
        expect(startGl2Sphere).not.toHaveBeenCalled();
        expect(fixture.componentInstance.backend()).toBe('canvas2d');
        expect(fixture.componentInstance.fallback).toHaveBeenCalledTimes(1);
    });

    it('releases a renderer that finishes starting after the component is gone', async () => {
        const gpu = renderer();
        let resolve!: (r: typeof gpu) => void;
        startGpuSphere.mockReturnValue(new Promise((r) => (resolve = r)));
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        fixture.destroy();
        resolve(gpu);
        await new Promise((r) => setTimeout(r));
        expect(gpu.dispose).toHaveBeenCalled();
        expect(fixture.componentInstance.backend()).toBe('pending');
    });
});
