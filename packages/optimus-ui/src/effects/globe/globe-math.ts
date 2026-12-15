import { LAND_MASK_RLE } from './land-mask';

/** Unit vector on the sphere: x right, y up, z towards the viewer when the point is at the view center. */
export type Vec3 = [number, number, number];

const DEG = Math.PI / 180;
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const MASK_WIDTH = 360;
export const MASK_HEIGHT = 180;

let mask: Uint8Array | undefined;

/** Decode the embedded run-length land mask once. */
export function decodeLandMask(rle: string = LAND_MASK_RLE): Uint8Array {
    const out = new Uint8Array(MASK_WIDTH * MASK_HEIGHT);
    let pos = 0;
    let value = 0;
    let run = 0;
    let shift = 0;
    for (let i = 0; i < rle.length; i++) {
        const c = ALPHA.indexOf(rle[i]);
        run |= (c & 31) << shift;
        if (c & 32) {
            shift += 5;
            continue;
        }
        if (value) out.fill(1, pos, Math.min(out.length, pos + run));
        pos += run;
        value ^= 1;
        run = 0;
        shift = 0;
    }
    return out;
}

/** True when the coordinate falls on land (1 degree resolution). */
export function isLand(lat: number, lng: number): boolean {
    mask ??= decodeLandMask();
    const row = Math.min(MASK_HEIGHT - 1, Math.max(0, Math.floor(90 - lat)));
    const col = (((Math.floor(lng + 180) % MASK_WIDTH) + MASK_WIDTH) % MASK_WIDTH) | 0;
    return mask[row * MASK_WIDTH + col] === 1;
}

/** Latitude/longitude in degrees to a unit vector. */
export function toVec(lat: number, lng: number): Vec3 {
    const la = lat * DEG;
    const ln = lng * DEG;
    const c = Math.cos(la);
    return [c * Math.sin(ln), Math.sin(la), c * Math.cos(ln)];
}

/** Unit vector back to latitude/longitude in degrees. */
export function toLatLng(v: Vec3): [number, number] {
    return [Math.asin(Math.max(-1, Math.min(1, v[1]))) / DEG, Math.atan2(v[0], v[2]) / DEG];
}

/** View rotation: the point (centerLat, centerLng) in degrees faces the viewer. */
export interface Rotation {
    cl: number;
    sl: number;
    ct: number;
    st: number;
}

export function makeRotation(centerLng: number, centerLat: number): Rotation {
    const l = centerLng * DEG;
    const t = centerLat * DEG;
    return { cl: Math.cos(l), sl: Math.sin(l), ct: Math.cos(t), st: Math.sin(t) };
}

/** Rotate a unit (or scaled) vector into view space. Writes into `out` to avoid allocations. */
export function rotate(x: number, y: number, z: number, r: Rotation, out: Vec3 = [0, 0, 0]): Vec3 {
    const x1 = x * r.cl - z * r.sl;
    const z1 = z * r.cl + x * r.sl;
    out[0] = x1;
    out[1] = y * r.ct - z1 * r.st;
    out[2] = y * r.st + z1 * r.ct;
    return out;
}

/** Angle in radians between two unit vectors. */
export function angle(a: Vec3, b: Vec3): number {
    return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
}

/** Point on the great circle from `a` to `b` at `t` in 0..1 (spherical interpolation), scaled by `radius`. */
export function greatCirclePoint(a: Vec3, b: Vec3, t: number, radius = 1, out: Vec3 = [0, 0, 0]): Vec3 {
    const w = angle(a, b);
    const s = Math.sin(w);
    const ka = s < 1e-6 ? 1 - t : Math.sin((1 - t) * w) / s;
    const kb = s < 1e-6 ? t : Math.sin(t * w) / s;
    out[0] = (a[0] * ka + b[0] * kb) * radius;
    out[1] = (a[1] * ka + b[1] * kb) * radius;
    out[2] = (a[2] * ka + b[2] * kb) * radius;
    return out;
}

/** Point on a lifted arc: great circle whose radius rises to `1 + altitude` at the middle. */
export function arcPoint(a: Vec3, b: Vec3, t: number, altitude: number, out: Vec3 = [0, 0, 0]): Vec3 {
    return greatCirclePoint(a, b, t, 1 + altitude * Math.sin(Math.PI * t), out);
}

/** Evenly spread points on the sphere (Fibonacci lattice), as a flat xyz array. */
export function fibonacciSphere(count: number): Float32Array {
    const out = new Float32Array(count * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
        const y = 1 - ((i + 0.5) / count) * 2;
        const r = Math.sqrt(1 - y * y);
        const a = golden * i;
        out[i * 3] = Math.cos(a) * r;
        out[i * 3 + 1] = y;
        out[i * 3 + 2] = Math.sin(a) * r;
    }
    return out;
}

/** Fibonacci points that fall on land, as a flat xyz array. Roughly 29% of `samples` survive. */
export function landDots(samples: number): Float32Array {
    const all = fibonacciSphere(samples);
    const keep: number[] = [];
    for (let i = 0; i < samples; i++) {
        const [lat, lng] = toLatLng([all[i * 3], all[i * 3 + 1], all[i * 3 + 2]]);
        if (isLand(lat, lng)) keep.push(all[i * 3], all[i * 3 + 1], all[i * 3 + 2]);
    }
    return Float32Array.from(keep);
}

/** CSS `rgba()` string from a 0..1 triple. */
export function rgba(c: readonly number[], alpha = 1): string {
    return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${alpha})`;
}

/** Linear blend of two 0..1 triples. */
export function mixRgb(a: readonly number[], b: readonly number[], t: number): [number, number, number] {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export interface GridDot {
    lat: number;
    lng: number;
}

/**
 * Land dots on a staggered ("diagonal") grid over the equirectangular world.
 * `rows` is the number of grid rows from pole to pole; columns use the same spacing,
 * and odd rows are shifted by half a step.
 */
export function landGrid(rows: number): GridDot[] {
    const n = Math.max(10, Math.round(rows));
    const step = 180 / n;
    const out: GridDot[] = [];
    for (let r = 0; r < n; r++) {
        const lat = 90 - (r + 0.5) * step;
        const shift = r % 2 ? step / 2 : 0;
        for (let lng = -180 + shift + step / 2; lng < 180; lng += step) {
            if (isLand(lat, lng)) out.push({ lat, lng });
        }
    }
    return out;
}

/** Point at `t` on a quadratic curve. */
export function quadPoint(sx: number, sy: number, cx: number, cy: number, ex: number, ey: number, t: number): [number, number] {
    const u = 1 - t;
    return [u * u * sx + 2 * u * t * cx + t * t * ex, u * u * sy + 2 * u * t * cy + t * t * ey];
}

/** Sub-curve of a quadratic curve from 0 to `t` (de Casteljau): returns its control and end points. */
export function quadHead(sx: number, sy: number, cx: number, cy: number, ex: number, ey: number, t: number): { cx: number; cy: number; ex: number; ey: number } {
    const [x, y] = quadPoint(sx, sy, cx, cy, ex, ey, t);
    return { cx: sx + t * (cx - sx), cy: sy + t * (cy - sy), ex: x, ey: y };
}
