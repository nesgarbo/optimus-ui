import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startGl2Sphere } from './globe-gl2';
import { SphereOptions, SphereRenderer, startGpuSphere } from './globe-gpu';
import { makeRotation, toVec } from './globe-math';
import { dotSpacing, packArcs, packHeader, packMarkers, routePoints, SphereFrame } from './globe-pack';

/**
 * Renders the same scene with every GPU backend the test browser offers and compares the pictures.
 * Backends that the browser lacks are skipped (and said so), so on a machine without WebGPU this still covers WebGL2.
 */
const SIZE = 240;

function scene(radiusScale: number) {
    const from = toVec(0, 0);
    const to = toVec(30, 60);
    const routes = [{ from, to, alt: 0.3, order: 0, color: [0.2, 0.7, 0.9], points: routePoints(from, to, 0.3) }];
    const markers = [{ position: toVec(20, -20), size: 0.1 }];
    return (f: SphereFrame, data: Float32Array): number => {
        const rotation = makeRotation(-30, 20);
        const radius = (Math.min(f.width, f.height) / 2) * radiusScale;
        const arcs = packArcs(data, routes, rotation, 0, { travel: 1, length: 0.9, rings: 1 });
        const markerCount = packMarkers(data, markers, rotation, radius, f.dpr);
        packHeader(data, f, {
            time: 0,
            radius,
            rotation,
            base: [0.02, 0.13, 0.34],
            specular: 0.14,
            land: [1, 1, 1, 0.7],
            halo: [1, 1, 1],
            haloStrength: 0.4,
            haloExtent: 0.16,
            rim: 0.6,
            tint: [0.22, 0.74, 0.97],
            tintAmount: 0.22,
            marker: [1, 0.4, 0.1],
            dotRadius: 1.2,
            dotSpacing: dotSpacing(14000),
            fill: 0.2,
            dotLit: false,
            limbDarken: 0.55,
            diffuse: 1,
            markers: markerCount,
            arcs,
            arcWidth: 2,
            rings: 1,
            ringRadius: 0.1
        });
        return arcs;
    };
}

function makeCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.style.cssText = `position:fixed;left:0;top:0;width:${SIZE}px;height:${SIZE}px`;
    document.body.appendChild(c);
    return c;
}

/** Draws one frame and copies it out in the same task, before the browser clears the drawing buffer. */
function grab(canvas: HTMLCanvasElement, r: SphereRenderer): ImageData {
    r.redraw();
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    const ctx = copy.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(canvas, 0, 0);
    return ctx.getImageData(0, 0, copy.width, copy.height);
}

describe('sphere shaders on a real GPU backend', () => {
    const canvases: HTMLCanvasElement[] = [];
    const renderers: SphereRenderer[] = [];

    beforeEach(() => {
        // Reduced motion: one static frame, no loop, so `redraw()` draws synchronously.
        vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    });

    afterEach(() => {
        renderers.splice(0).forEach((r) => r.dispose());
        canvases.splice(0).forEach((c) => c.remove());
        vi.unstubAllGlobals();
    });

    async function start(kind: 'webgpu' | 'webgl2', fill: SphereOptions['fill']): Promise<{ canvas: HTMLCanvasElement; image: ImageData } | undefined> {
        const canvas = makeCanvas();
        canvases.push(canvas);
        const r = kind === 'webgpu' ? await startGpuSphere(canvas, { fill, maxPixelRatio: 1 }) : startGl2Sphere(canvas, { fill, maxPixelRatio: 1 });
        if (!r) {
            console.warn(`[globe-render.test] ${kind} is not available in this browser, skipped.`);
            return undefined;
        }
        renderers.push(r);
        await new Promise((res) => setTimeout(res, 50));
        return { canvas, image: grab(canvas, r) };
    }

    const alphaAt = (img: ImageData, x: number, y: number) => img.data[(y * img.width + x) * 4 + 3];

    it('draws an anti-aliased sphere on a transparent background (WebGL2)', async () => {
        const out = await start('webgl2', scene(0.74));
        if (!out) return;
        const { image } = out;
        expect(image.width).toBe(SIZE);
        // Center is opaque, the corner is empty or just halo.
        expect(alphaAt(image, SIZE / 2, SIZE / 2)).toBe(255);
        expect(alphaAt(image, 2, 2)).toBeLessThan(10);
        // About pi * r^2 of the canvas is the sphere (radius 0.74 * SIZE / 2), plus the halo ring around it.
        let opaque = 0;
        for (let i = 3; i < image.data.length; i += 4) if (image.data[i] > 250) opaque++;
        const expected = Math.PI * (0.74 * (SIZE / 2)) ** 2;
        expect(opaque).toBeGreaterThan(expected * 0.95);
        expect(opaque).toBeLessThan(expected * 1.1);
    });

    it('WebGPU and WebGL2 draw the same picture', async () => {
        const gpu = await start('webgpu', scene(0.74));
        const gl = await start('webgl2', scene(0.74));
        if (!gpu || !gl) return;
        let diff = 0;
        let bad = 0;
        const n = SIZE * SIZE;
        for (let i = 0; i < n; i++) {
            for (let k = 0; k < 4; k++) {
                const d = Math.abs(gpu.image.data[i * 4 + k] - gl.image.data[i * 4 + k]);
                diff += d;
                if (d > 40) bad++;
            }
        }
        // Mean error under 1.5 / 255 per channel, and almost no pixel far off (trig differences on edges only).
        expect(diff / (n * 4)).toBeLessThan(1.5);
        expect(bad / (n * 4)).toBeLessThan(0.003);
    });
});
