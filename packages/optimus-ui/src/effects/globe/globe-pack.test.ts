import { describe, expect, it } from 'vitest';
import { arcPoint, decodeLandMask, isLand, makeRotation, MASK_HEIGHT, MASK_WIDTH, rotate, toVec } from './globe-math';
import { cssAlpha } from './globe-theme';
import {
    ARC_STRIDE,
    ARCS_AT,
    arcPhase,
    buildLandTexture,
    DATA_FLOATS,
    DATA_SLOTS,
    DATA_WIDTH,
    dotSpacing,
    LIGHT,
    MARKERS_AT,
    MAX_ARCS,
    MAX_MARKERS,
    packArcs,
    packHeader,
    packMarkers,
    routePoints,
    SEGMENTS,
    Slot,
    SphereLook,
    usedSlots
} from './globe-pack';
import { SPHERE_GLSL, SPHERE_WGSL } from './globe-sphere.shader';

const frame = { time: 0, dt: 0, width: 800, height: 600, dpr: 2 };

function look(over: Partial<SphereLook> = {}): SphereLook {
    return {
        time: 1.5,
        radius: 250,
        rotation: makeRotation(30, 20),
        base: [0.1, 0.2, 0.3],
        specular: 0.1,
        land: [1, 1, 1, 0.7],
        halo: [0.5, 0.6, 0.7],
        haloStrength: 0.4,
        haloExtent: 0.16,
        rim: 0.5,
        tint: [0.2, 0.7, 0.9],
        tintAmount: 0.22,
        marker: [1, 0.4, 0.1],
        dotRadius: 1.1,
        dotSpacing: dotSpacing(14000),
        fill: 0.2,
        dotLit: false,
        limbDarken: 0.55,
        diffuse: 1,
        markers: 3,
        arcs: 2,
        arcWidth: 2,
        rings: 1,
        ringRadius: 0.1,
        ...over
    };
}

const slot = (data: Float32Array, i: number) => Array.from(data.subarray(i * 4, i * 4 + 4));

describe('data block layout', () => {
    it('fits whole texture rows and keeps the arcs after the markers', () => {
        expect(ARCS_AT).toBe(MARKERS_AT + MAX_MARKERS);
        expect(ARC_STRIDE).toBe(4 + SEGMENTS + 1);
        expect(DATA_SLOTS % DATA_WIDTH).toBe(0);
        expect(DATA_SLOTS).toBeGreaterThanOrEqual(ARCS_AT + MAX_ARCS * ARC_STRIDE);
        expect(DATA_FLOATS).toBe(DATA_SLOTS * 4);
        // A uniform buffer holds at most 64 KiB by default.
        expect(DATA_FLOATS * 4).toBeLessThanOrEqual(65536);
    });

    it('counts the slots to upload', () => {
        expect(usedSlots(0)).toBe(ARCS_AT);
        expect(usedSlots(3)).toBe(ARCS_AT + 3 * ARC_STRIDE);
    });

    it('light is a unit vector facing the viewer', () => {
        expect(Math.hypot(...LIGHT)).toBeCloseTo(1);
        expect(LIGHT[2]).toBeGreaterThan(0);
    });
});

describe('packHeader', () => {
    it('writes the frame, view and look into their slots', () => {
        const data = new Float32Array(DATA_FLOATS);
        packHeader(data, frame, look());
        const r = makeRotation(30, 20);
        expect(slot(data, Slot.frame)).toEqual([1.5, 800, 600, 250]);
        expect(slot(data, Slot.rot).map((v) => +v.toFixed(5))).toEqual([r.cl, r.sl, r.ct, r.st].map((v) => +v.toFixed(5)));
        expect(slot(data, Slot.land)[3]).toBeCloseTo(0.7);
        expect(slot(data, Slot.dots)[0]).toBeCloseTo(1.1 / 250);
        expect(slot(data, Slot.dots)[3]).toBe(0);
        expect(slot(data, Slot.counts)).toEqual([3, 2, 2, 1]);
        expect(slot(data, Slot.ring)[1]).toBeCloseTo(2.4);
        expect(slot(data, Slot.light).slice(0, 3)).toEqual(LIGHT.map((v) => Math.fround(v)));
    });

    it('caps the ring count', () => {
        const data = new Float32Array(DATA_FLOATS);
        packHeader(data, frame, look({ rings: 99 }));
        expect(slot(data, Slot.counts)[3]).toBe(4);
        packHeader(data, frame, look({ rings: -3 }));
        expect(slot(data, Slot.counts)[3]).toBe(0);
    });

    it('turns samples into a lattice spacing', () => {
        // N points over 4 pi steradians: spacing^2 * N = 4 pi.
        expect(dotSpacing(14000) ** 2 * 14000).toBeCloseTo(4 * Math.PI);
        expect(dotSpacing(0)).toBeGreaterThan(0);
    });
});

describe('packMarkers', () => {
    it('projects markers to view space and hides the far side', () => {
        const data = new Float32Array(DATA_FLOATS);
        const rot = makeRotation(0, 0);
        const n = packMarkers(
            data,
            [
                { position: toVec(0, 0), size: 0.1 },
                { position: toVec(0, 180), size: 0.1 }
            ],
            rot,
            200,
            1
        );
        expect(n).toBe(2);
        const [x, y, z, size] = slot(data, MARKERS_AT);
        expect([x, y, z]).toEqual([0, 0, 1].map((v) => Math.fround(v)));
        expect(size).toBeCloseTo(Math.max(2, 0.1 * 200 * 0.35 + 200 * 0.012));
        expect(slot(data, MARKERS_AT + 1)[3]).toBe(0);
    });

    it('scales the minimum size with the pixel ratio and caps the count', () => {
        const data = new Float32Array(DATA_FLOATS);
        packMarkers(data, [{ position: toVec(0, 0), size: 0 }], makeRotation(0, 0), 10, 3);
        expect(slot(data, MARKERS_AT)[3]).toBeCloseTo(6);
        const many = Array.from({ length: MAX_MARKERS + 10 }, () => ({ position: toVec(0, 0) as [number, number, number], size: 0.05 }));
        expect(packMarkers(data, many, makeRotation(0, 0), 100, 1)).toBe(MAX_MARKERS);
    });
});

describe('arcs', () => {
    const from = toVec(0, 0);
    const to = toVec(0, 90);
    const route = { from, to, alt: 0.3, order: 0, color: [0.1, 0.2, 0.3], points: routePoints(from, to, 0.3) };

    it('builds a lifted polyline with both ends on the surface', () => {
        const p = route.points;
        expect(p.length).toBe((SEGMENTS + 1) * 3);
        expect(Math.hypot(p[0], p[1], p[2])).toBeCloseTo(1);
        expect(Math.hypot(p[SEGMENTS * 3], p[SEGMENTS * 3 + 1], p[SEGMENTS * 3 + 2])).toBeCloseTo(1);
        const mid = (SEGMENTS / 2) * 3;
        expect(Math.hypot(p[mid], p[mid + 1], p[mid + 2])).toBeCloseTo(1.3);
        const ref = arcPoint(from, to, 0.25, 0.3);
        const q = (SEGMENTS / 4) * 3;
        expect(p[q]).toBeCloseTo(ref[0]);
        expect(p[q + 2]).toBeCloseTo(ref[2]);
    });

    it('times the trip: wait, travel, trail, rings, idle', () => {
        // order 2 starts 0.6 s late with travel = 1.
        expect(arcPhase(0.3, 2, 1, 0.9, 1).active).toBe(false);
        // Static frame: whole arc, no trail, no rings.
        expect(arcPhase(0, 2, 1, 0.9, 1)).toEqual({ active: true, head: -1, tail: -1, track: 0.6, ring: -1 });
        // Travelling: head moves from 0 to 1, tail follows `length` behind.
        const mid = arcPhase(0.5, 0, 1, 0.4, 1);
        expect(mid.head).toBeCloseTo(0.5);
        expect(mid.tail).toBeCloseTo(0.1);
        expect(mid.ring).toBe(-1);
        // Arrived: rings expand for 1.2 trips, none when disabled.
        const arrived = arcPhase(1.6, 0, 1, 0.9, 1);
        expect(arrived.ring).toBeCloseTo(0.6 / 1.2);
        expect(arcPhase(1.6, 0, 1, 0.9, 0).ring).toBe(-1);
        // Idle at the end of the cycle (2.2 trips): the trail is gone, the faint track stays.
        const idle = arcPhase(2.1, 0, 1, 0.5, 1);
        expect(idle.head).toBe(-1);
        expect(idle.track).toBeCloseTo(0.1);
    });

    it('writes meta, bounding box, ring and polyline in view space', () => {
        const data = new Float32Array(DATA_FLOATS);
        const rot = makeRotation(0, 0);
        const n = packArcs(data, [route], rot, 0.5, { travel: 1, length: 0.4, rings: 1 });
        expect(n).toBe(1);
        const meta = slot(data, ARCS_AT);
        expect(meta[0]).toBeCloseTo(0.5);
        expect(meta[1]).toBeCloseTo(0.1);
        expect(meta[3]).toBe(1);
        expect(slot(data, ARCS_AT + 1)).toEqual([0.1, 0.2, 0.3, 1].map((v) => Math.fround(v)));
        const box = slot(data, ARCS_AT + 2);
        expect(box[0]).toBeLessThanOrEqual(box[2]);
        expect(box[1]).toBeLessThanOrEqual(box[3]);
        // The arc starts at the view center and rises to 1.3 over the sphere.
        const first = slot(data, ARCS_AT + 4);
        expect([first[0], first[1], first[2], first[3]]).toEqual([0, 0, 1, 0]);
        const last = slot(data, ARCS_AT + 4 + SEGMENTS);
        expect(last[3]).toBe(1);
        expect(last[0]).toBeCloseTo(1);
        // Ring centered on the end of the arc, not showing yet.
        const ring = slot(data, ARCS_AT + 3);
        expect(ring[0]).toBeCloseTo(1);
        expect(ring[3]).toBe(-1);
    });

    it('marks waiting arcs inactive and caps the count', () => {
        const data = new Float32Array(DATA_FLOATS);
        packArcs(data, [{ ...route, order: 5 }], makeRotation(0, 0), 0.1, { travel: 1, length: 0.9, rings: 1 });
        expect(slot(data, ARCS_AT)[3]).toBe(0);
        const many = Array.from({ length: MAX_ARCS + 5 }, () => route);
        expect(packArcs(data, many, makeRotation(0, 0), 0, { travel: 1, length: 0.9, rings: 1 })).toBe(MAX_ARCS);
    });
});

describe('land texture', () => {
    const tex = buildLandTexture();

    it('has one byte per cell and a plausible land ratio', () => {
        expect(tex.length).toBe(MASK_WIDTH * MASK_HEIGHT);
        const land = tex.reduce((a, b) => a + b / 255, 0) / tex.length;
        expect(land).toBeGreaterThan(0.25);
        expect(land).toBeLessThan(0.35);
    });

    it('keeps land as land and sea as sea away from the coast', () => {
        const at = (lat: number, lng: number) => tex[Math.min(MASK_HEIGHT - 1, Math.floor(90 - lat)) * MASK_WIDTH + (Math.floor(lng + 180) % MASK_WIDTH)];
        expect(at(40, -100)).toBeGreaterThan(200); // USA
        expect(at(0, -150)).toBeLessThan(20); // Pacific
    });

    it('softens the coast: blocks become ramps', () => {
        const mask = decodeLandMask();
        const raw = new Set(mask);
        expect(raw.size).toBe(2);
        const soft = new Set(tex);
        expect(soft.size).toBeGreaterThan(8);
    });

    it('wraps in longitude and clamps in latitude', () => {
        const mask = new Uint8Array(MASK_WIDTH * MASK_HEIGHT);
        mask[50 * MASK_WIDTH] = 1; // first column
        const out = buildLandTexture(mask);
        expect(out[50 * MASK_WIDTH + MASK_WIDTH - 1]).toBeGreaterThan(0); // spills across the seam
        const top = new Uint8Array(MASK_WIDTH * MASK_HEIGHT).fill(0);
        top.fill(1, 0, MASK_WIDTH);
        const t = buildLandTexture(top);
        expect(t[0]).toBeGreaterThan(t[MASK_WIDTH * 2]);
        expect(t[0]).toBe(Math.round(((6 + 1) / 8) * 255)); // pole row keeps its own weight: clamped, not wrapped
    });

    it('agrees with isLand on cell centers inside the continents', () => {
        for (const [lat, lng] of [
            [48, 10],
            [-25, 135],
            [60, 90]
        ]) {
            expect(isLand(lat, lng)).toBe(true);
            expect(tex[Math.floor(90 - lat) * MASK_WIDTH + Math.floor(lng + 180)]).toBeGreaterThan(190);
        }
    });
});

/** The shader walks from the view back to the globe with these formulas. They must undo `rotate`. */
describe('shader maths mirror', () => {
    it('inverse view rotation undoes rotate()', () => {
        const rot = makeRotation(-47, 33);
        const g = toVec(12, 100);
        const v = rotate(g[0], g[1], g[2], rot);
        const gy = v[1] * rot.ct + v[2] * rot.st;
        const gz1 = v[2] * rot.ct - v[1] * rot.st;
        const p = [v[0] * rot.cl + gz1 * rot.sl, gy, gz1 * rot.cl - v[0] * rot.sl];
        expect(p[0]).toBeCloseTo(g[0]);
        expect(p[1]).toBeCloseTo(g[1]);
        expect(p[2]).toBeCloseTo(g[2]);
    });

    it('the lat/lng the shader derives matches the texture addressing', () => {
        // u = lng / tau + 0.5, v = 0.5 - lat / pi: the cell of (lat, lng) in degrees.
        const lat = 40;
        const lng = -100;
        const u = ((lng * Math.PI) / 180 / (2 * Math.PI) + 0.5) * MASK_WIDTH;
        const v = (0.5 - (lat * Math.PI) / 180 / Math.PI) * MASK_HEIGHT;
        expect(Math.floor(u)).toBe(Math.floor(lng + 180));
        expect(Math.floor(v)).toBe(Math.floor(90 - lat));
    });
});

describe('shader sources', () => {
    const balanced = (src: string) => {
        let depth = 0;
        for (const c of src) {
            if (c === '{' || c === '(') depth++;
            if (c === '}' || c === ')') depth--;
            if (depth < 0) return false;
        }
        return depth === 0;
    };

    it('are complete: no leftover template markers, balanced brackets', () => {
        for (const src of [SPHERE_WGSL, SPHERE_GLSL]) {
            expect(src).not.toContain('${');
            expect(src).not.toContain('undefined');
            expect(src).not.toContain('NaN');
            expect(balanced(src)).toBe(true);
        }
    });

    it('share the layout constants with the packer', () => {
        expect(SPHERE_WGSL).toContain(`array<vec4f, ${DATA_SLOTS}>`);
        expect(SPHERE_WGSL).toContain(`ARCS_AT: i32 = ${ARCS_AT}`);
        expect(SPHERE_GLSL).toContain(`#define ARC_STRIDE ${ARC_STRIDE}`);
        expect(SPHERE_GLSL).toContain(`i & ${DATA_WIDTH - 1}`);
        expect(SPHERE_GLSL).toContain('i >> 8');
        expect(SPHERE_GLSL.startsWith('#version 300 es')).toBe(true);
        expect(SPHERE_GLSL).toContain('precision highp sampler2D');
        expect(SPHERE_WGSL).toContain('@fragment fn fs');
        expect(SPHERE_WGSL).toContain('@vertex fn vs');
    });

    it('read the same header slots in both languages', () => {
        for (let i = 0; i <= Slot.light; i++) {
            expect(SPHERE_WGSL).toContain(`D[${i}]`);
            expect(SPHERE_GLSL).toContain(`D(${i})`);
        }
    });
});

describe('cssAlpha', () => {
    it('reads the alpha of the colors a browser reports', () => {
        expect(cssAlpha('rgba(255, 255, 255, 0.7)')).toBeCloseTo(0.7);
        expect(cssAlpha('rgb(255 255 255 / 0.5)')).toBeCloseTo(0.5);
        expect(cssAlpha('rgb(255 255 255 / 25%)')).toBeCloseTo(0.25);
        expect(cssAlpha('oklch(0.7 0.1 200 / 0.4)')).toBeCloseTo(0.4);
    });

    it('is 1 for opaque colors, even when the blue channel looks like an alpha', () => {
        expect(cssAlpha('rgb(0, 0, 0)')).toBe(1);
        expect(cssAlpha('rgb(10, 20, 30)')).toBe(1);
        expect(cssAlpha('#38bdf8')).toBe(1);
    });
});
