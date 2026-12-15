import { arcPoint, decodeLandMask, MASK_HEIGHT, MASK_WIDTH, Rotation, rotate, Vec3 } from './globe-math';

/**
 * The sphere shader (WGSL and GLSL) reads ONE block of vec4 values, laid out as below. The CPU only writes
 * the block: a header with the look and the view, the projected markers and the projected arc polylines.
 * Everything per pixel (lighting, land, dots, rings, anti-aliasing) happens in the shader.
 *
 *   slot 0..15                      header (see `Slot`)
 *   slot MARKERS_AT + i             marker i:  x, y, z (view space), radius in device px (0 = hidden)
 *   slot ARCS_AT + a * ARC_STRIDE   arc a:     +0 head, tail, track alpha, active      (arc parameter 0..1)
 *                                              +1 rgb, 1
 *                                              +2 bounding box x0, y0, x1, y1          (view space, y up)
 *                                              +3 ring center x, y, z, ring progress   (< 0 = no ring)
 *                                              +4.. SEGMENTS + 1 points x, y, z, t     (view space, radius 1 = globe)
 */
export const SEGMENTS = 32;
export const MAX_MARKERS = 64;
export const MAX_ARCS = 64;
export const MAX_RINGS = 4;
export const HEADER_SLOTS = 16;
export const MARKERS_AT = HEADER_SLOTS;
export const ARCS_AT = MARKERS_AT + MAX_MARKERS;
export const ARC_STRIDE = 4 + SEGMENTS + 1;
/** Width of the data texture used by the WebGL2 fallback (slots per row). */
export const DATA_WIDTH = 256;
/** Total slots, rounded up to a whole number of texture rows. */
export const DATA_SLOTS = Math.ceil((ARCS_AT + MAX_ARCS * ARC_STRIDE) / DATA_WIDTH) * DATA_WIDTH;
export const DATA_FLOATS = DATA_SLOTS * 4;

/** Header slot indexes. */
export const Slot = {
    /** time, width, height, radius (device px) */
    frame: 0,
    /** cos/sin of the longitude, cos/sin of the latitude of the view */
    rot: 1,
    /** sphere rgb, specular strength */
    base: 2,
    /** land rgba (dots and fill) */
    land: 3,
    /** halo and rim rgb, halo alpha at the sphere edge */
    halo: 4,
    /** light tint rgb, tint amount */
    tint: 5,
    /** marker rgb */
    marker: 6,
    /** dot angular radius, dot spacing (rad), land fill alpha, dots are lit (0 or 1) */
    dots: 7,
    /** halo extent (fraction of the radius), rim strength, limb darkening, diffuse strength */
    atmo: 8,
    /** marker count, arc count, arc width (device px), ring count */
    counts: 9,
    /** ring radius (rad), ring width (device px), device pixel ratio */
    ring: 10,
    /** unit light direction in view space */
    light: 11
} as const;

/** Light comes from the upper left, towards the viewer. Unit vector in view space. */
export const LIGHT: Vec3 = (() => {
    const l = Math.hypot(-0.45, 0.55, 0.7);
    return [-0.45 / l, 0.55 / l, 0.7 / l];
})();

/** One rendered frame, as the loops report it. */
export interface SphereFrame {
    /** Seconds since the start, owned by the component. Unused by the backends. */
    time: number;
    /** Seconds since the previous frame, 0 for a static frame. */
    dt: number;
    /** Canvas size in device pixels. */
    width: number;
    height: number;
    /** Device pixels per CSS pixel. */
    dpr: number;
}

/** Everything the header needs. Colors are 0..1 triples (land is rgba). */
export interface SphereLook {
    time: number;
    /** Sphere radius in device pixels. */
    radius: number;
    rotation: Rotation;
    base: readonly number[];
    specular: number;
    land: readonly number[];
    halo: readonly number[];
    haloStrength: number;
    /** Halo thickness as a fraction of the radius. */
    haloExtent: number;
    rim: number;
    tint: readonly number[];
    tintAmount: number;
    marker: readonly number[];
    /** Radius of a land dot in device pixels. */
    dotRadius: number;
    /** Angular distance between dots, in radians. */
    dotSpacing: number;
    /** Alpha of the continuous land fill, 0 for dots only. */
    fill: number;
    /** Dots get brighter on the lit side. */
    dotLit: boolean;
    limbDarken: number;
    diffuse: number;
    markers: number;
    arcs: number;
    arcWidth: number;
    rings: number;
    /** Maximum ring radius in radians. */
    ringRadius: number;
}

const set4 = (data: Float32Array, slot: number, a: number, b: number, c: number, d: number): void => {
    const o = slot * 4;
    data[o] = a;
    data[o + 1] = b;
    data[o + 2] = c;
    data[o + 3] = d;
};

/** Angular spacing of a lattice that has about `samples` points over the whole sphere. */
export function dotSpacing(samples: number): number {
    return Math.sqrt((4 * Math.PI) / Math.max(1, samples));
}

/** Writes the header of the data block. */
export function packHeader(data: Float32Array, frame: SphereFrame, look: SphereLook): void {
    const r = look.rotation;
    set4(data, Slot.frame, look.time, frame.width, frame.height, look.radius);
    set4(data, Slot.rot, r.cl, r.sl, r.ct, r.st);
    set4(data, Slot.base, look.base[0], look.base[1], look.base[2], look.specular);
    set4(data, Slot.land, look.land[0], look.land[1], look.land[2], look.land[3] ?? 1);
    set4(data, Slot.halo, look.halo[0], look.halo[1], look.halo[2], look.haloStrength);
    set4(data, Slot.tint, look.tint[0], look.tint[1], look.tint[2], look.tintAmount);
    set4(data, Slot.marker, look.marker[0], look.marker[1], look.marker[2], 0);
    set4(data, Slot.dots, look.dotRadius / Math.max(1, look.radius), look.dotSpacing, look.fill, look.dotLit ? 1 : 0);
    set4(data, Slot.atmo, look.haloExtent, look.rim, look.limbDarken, look.diffuse);
    set4(data, Slot.counts, look.markers, look.arcs, look.arcWidth, Math.min(MAX_RINGS, Math.max(0, Math.round(look.rings))));
    set4(data, Slot.ring, look.ringRadius, Math.max(1, frame.dpr) * 1.2, frame.dpr, 0);
    set4(data, Slot.light, LIGHT[0], LIGHT[1], LIGHT[2], 0);
}

export interface MarkerInput {
    /** Unit vector in globe space. */
    position: Vec3;
    /** 0 to 1, relative. */
    size: number;
}

/**
 * Projects markers into the data block. Markers on the far side get a zero radius so the shader skips them.
 * Returns the number written.
 */
export function packMarkers(data: Float32Array, markers: readonly MarkerInput[], rot: Rotation, radius: number, dpr: number): number {
    const n = Math.min(MAX_MARKERS, markers.length);
    const v: Vec3 = [0, 0, 0];
    for (let i = 0; i < n; i++) {
        const m = markers[i];
        rotate(m.position[0], m.position[1], m.position[2], rot, v);
        const size = v[2] <= 0.05 ? 0 : Math.max(2 * dpr, m.size * radius * 0.35 + radius * 0.012) * v[2];
        set4(data, MARKERS_AT + i, v[0], v[1], v[2], size);
    }
    return n;
}

/** An arc between two points of the globe, with its polyline in globe space ready to rotate. */
export interface RouteInput {
    from: Vec3;
    to: Vec3;
    alt: number;
    order: number;
    color: readonly number[];
    /** `SEGMENTS + 1` points, xyz each, in globe space. See `routePoints`. */
    points: Float32Array;
}

/** Polyline of a lifted great-circle arc in globe space, as a flat xyz array. */
export function routePoints(from: Vec3, to: Vec3, alt: number): Float32Array {
    const out = new Float32Array((SEGMENTS + 1) * 3);
    const p: Vec3 = [0, 0, 0];
    for (let i = 0; i <= SEGMENTS; i++) {
        arcPoint(from, to, i / SEGMENTS, alt, p);
        out.set(p, i * 3);
    }
    return out;
}

/** Animation state of one arc at a given time. */
export interface ArcPhase {
    /** False while the arc waits for its turn in the first cycle. */
    active: boolean;
    /** Head and tail of the travelling trail along the arc, 0..1. Both -1 when there is no trail. */
    head: number;
    tail: number;
    /** Alpha of the faint track along the whole arc. */
    track: number;
    /** Progress of the pulse rings at the end of the arc, 0..1, or -1 when they are not showing. */
    ring: number;
}

/**
 * Timeline of one arc. An arc travels for `travel` seconds, then idles; the cycle is 2.2 trips long and arcs
 * with a higher `order` start later. At time 0 (static frame) the whole arc shows and nothing moves.
 */
export function arcPhase(time: number, order: number, travel: number, length: number, rings: number): ArcPhase {
    const cycle = travel * 2.2;
    const local = time - order * travel * 0.3;
    if (time === 0) return { active: true, head: -1, tail: -1, track: 0.6, ring: -1 };
    if (local < 0) return { active: false, head: -1, tail: -1, track: 0, ring: -1 };
    const phase = (local % cycle) / travel;
    const head = Math.min(1 + length, phase);
    const tail = Math.max(0, head - length);
    const end = Math.min(1, head);
    const since = (local % cycle) - travel;
    const ring = rings > 0 && since >= 0 && since < travel * 1.2 ? since / (travel * 1.2) : -1;
    return end > tail ? { active: true, head: end, tail, track: 0.1, ring } : { active: true, head: -1, tail: -1, track: 0.1, ring };
}

export interface ArcTiming {
    /** Seconds one trip takes. */
    travel: number;
    /** Visible fraction of an arc while it travels. */
    length: number;
    /** Ring count, 0 hides them. */
    rings: number;
}

/** Rotates every arc into view space and writes its meta and polyline. Returns the number of arcs. */
export function packArcs(data: Float32Array, routes: readonly RouteInput[], rot: Rotation, time: number, timing: ArcTiming): number {
    const n = Math.min(MAX_ARCS, routes.length);
    const v: Vec3 = [0, 0, 0];
    for (let a = 0; a < n; a++) {
        const route = routes[a];
        const base = ARCS_AT + a * ARC_STRIDE;
        const ph = arcPhase(time, route.order, timing.travel, timing.length, timing.rings);
        if (!ph.active) {
            set4(data, base, -1, -1, 0, 0);
            continue;
        }
        set4(data, base, ph.head, ph.tail, ph.track, 1);
        set4(data, base + 1, route.color[0], route.color[1], route.color[2], 1);
        let x0 = Infinity;
        let y0 = Infinity;
        let x1 = -Infinity;
        let y1 = -Infinity;
        for (let i = 0; i <= SEGMENTS; i++) {
            rotate(route.points[i * 3], route.points[i * 3 + 1], route.points[i * 3 + 2], rot, v);
            set4(data, base + 4 + i, v[0], v[1], v[2], i / SEGMENTS);
            if (v[0] < x0) x0 = v[0];
            if (v[0] > x1) x1 = v[0];
            if (v[1] < y0) y0 = v[1];
            if (v[1] > y1) y1 = v[1];
        }
        set4(data, base + 2, x0, y0, x1, y1);
        rotate(route.to[0], route.to[1], route.to[2], rot, v);
        set4(data, base + 3, v[0], v[1], v[2], ph.ring);
    }
    return n;
}

/** Number of data slots in use for `arcs` arcs, markers included (what to upload each frame). */
export function usedSlots(arcs: number): number {
    return arcs > 0 ? ARCS_AT + arcs * ARC_STRIDE : ARCS_AT;
}

/**
 * Land/sea texture for the shader: the 1 degree mask, softened with a light separable blur so that bilinear
 * sampling and a threshold at 0.5 give round coastlines instead of blocks. One byte per cell, 0..255, row 0 at
 * latitude 89.5, column 0 at longitude -179.5. Longitude wraps, latitude clamps.
 */
export function buildLandTexture(mask: Uint8Array = decodeLandMask()): Uint8Array {
    const w = MASK_WIDTH;
    const h = MASK_HEIGHT;
    const tmp = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const l = mask[y * w + ((x + w - 1) % w)];
            const c = mask[y * w + x];
            const r = mask[y * w + ((x + 1) % w)];
            tmp[y * w + x] = (l + 6 * c + r) / 8;
        }
    }
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
        const up = Math.max(0, y - 1);
        const down = Math.min(h - 1, y + 1);
        for (let x = 0; x < w; x++) {
            const v = (tmp[up * w + x] + 6 * tmp[y * w + x] + tmp[down * w + x]) / 8;
            out[y * w + x] = Math.round(v * 255);
        }
    }
    return out;
}
