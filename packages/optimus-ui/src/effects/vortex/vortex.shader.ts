import { VORTEX_VIEW } from './vortex.logic';

/** Floats in the uniform buffer, see `U` below. Allocate `VORTEX_UNIFORM_FLOATS * 4` bytes. */
export const VORTEX_UNIFORM_FLOATS = 28;

/** Bytes per ribbon point in the storage buffer, see `Pt` below. */
export const VORTEX_POINT_BYTES = 32;

const COMMON = /* wgsl */ `
struct U {
    size: vec2f,
    time: f32,
    dur: f32,
    hw: f32,
    n: u32,
    m: u32,
    still: f32,
    g1a: vec4f,
    g1b: vec4f,
    g2a: vec4f,
    g2b: vec4f,
    alpha: f32
}
struct Pt { l: vec2f, r: vec2f, g: f32, hw: f32, pad0: f32, pad1: f32 }
@group(0) @binding(0) var<uniform> u: U;
`;

/**
 * Compute shader: every thread builds one point of one wave's ribbon. A wave is the SVG path
 * `M0 600 C c c/2, 2000-c 1200-c/2, 2000 600` under the `p-vortex-spin` keyframes (rotateX, translateY, scale about the
 * viewBox center), drawn with `slice` scaling. It writes the two edge vertices already in canvas px (extended by 1 px for
 * anti-aliasing), the gradient position and the half width in px. `CPU twin`: `wavePoint`, `waveKey`, `projectPoint`.
 */
export const VORTEX_COMPUTE_WGSL = /* wgsl */ `${COMMON}
@group(0) @binding(1) var<storage, read_write> pts: array<Pt>;
const PI = 3.14159265359;
fn bez(c: f32, t: f32) -> vec2f {
    let s = 1.0 - t;
    let a = vec2f(0.0, 600.0);
    let b = vec2f(c, c * 0.5);
    let d = vec2f(${VORTEX_VIEW.width}.0 - c, ${VORTEX_VIEW.height}.0 - c * 0.5);
    let e = vec2f(${VORTEX_VIEW.width}.0, 600.0);
    return a * (s * s * s) + b * (3.0 * s * s * t) + d * (3.0 * s * t * t) + e * (t * t * t);
}
fn bezd(c: f32, t: f32) -> vec2f {
    let s = 1.0 - t;
    let a = vec2f(0.0, 600.0);
    let b = vec2f(c, c * 0.5);
    let d = vec2f(${VORTEX_VIEW.width}.0 - c, ${VORTEX_VIEW.height}.0 - c * 0.5);
    let e = vec2f(${VORTEX_VIEW.width}.0, 600.0);
    return (b - a) * (3.0 * s * s) + (d - b) * (6.0 * s * t) + (e - d) * (3.0 * t * t);
}
fn project(p: vec2f, key: vec3f) -> vec2f {
    let sc = max(u.size.x / ${VORTEX_VIEW.width}.0, u.size.y / ${VORTEX_VIEW.height}.0);
    let q = p - vec2f(1000.0, 600.0);
    let x = q.x * key.z;
    let y = (q.y * key.z + key.y) * cos(key.x);
    return u.size * 0.5 + vec2f(x, y) * sc;
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
    let per = u.m + 1u;
    let i = gid.x;
    if (i >= u.n * per) { return; }
    let w = i / per;
    let k = i % per;
    let t = f32(k) / f32(u.m);
    let c = 100.0 + f32(w + 1u) * 20.0;
    var key = vec3f(0.0, 0.0, 1.0);
    if (u.still < 0.5) {
        let ph = fract(u.time / max(u.dur, 0.001) + f32(w) * 0.5 / f32(u.n));
        let f = fract(ph * 2.0);
        let tri = 1.0 - abs(2.0 * f - 1.0);
        let sg = select(-1.0, 1.0, ph >= 0.5);
        key = vec3f(ph * 2.0 * PI, sg * ${VORTEX_VIEW.height * 0.02} * tri, 1.0 + sg * 0.03 * tri);
    }
    let p = bez(c, t);
    let d = bezd(c, t);
    var nrm = vec2f(0.0, 1.0);
    if (length(d) > 1e-6) { nrm = normalize(vec2f(-d.y, d.x)); }
    let mid = project(p, key);
    let l = project(p + nrm * u.hw, key);
    let r = project(p - nrm * u.hw, key);
    let e = r - l;
    let hw = length(e) * 0.5;
    var dir = vec2f(0.0, 1.0);
    if (hw > 0.0001) { dir = e / (2.0 * hw); }
    let ext = hw + 1.0;
    pts[i] = Pt(mid - dir * ext, mid + dir * ext, clamp(p.x / ${VORTEX_VIEW.width}.0, 0.0, 1.0), hw, 0.0, 0.0);
}
`;

/** Render shader: one triangle strip per wave (instance), two vertices per point, edge anti-aliasing, premultiplied alpha. */
export const VORTEX_RENDER_WGSL = /* wgsl */ `${COMMON}
@group(0) @binding(1) var<storage, read> pts: array<Pt>;
struct V { @builtin(position) pos: vec4f, @location(0) across: f32, @location(1) hw: f32, @location(2) col: vec3f }
@vertex
fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) wi: u32) -> V {
    let pt = pts[wi * (u.m + 1u) + (vi >> 1u)];
    let right = (vi & 1u) == 1u;
    let c = select(pt.l, pt.r, right);
    // Waves alternate gradients: the 1-based index is even for the second one.
    let second = (wi & 1u) == 1u;
    var o: V;
    o.pos = vec4f(c.x / u.size.x * 2.0 - 1.0, 1.0 - c.y / u.size.y * 2.0, 0.0, 1.0);
    o.across = select(-1.0, 1.0, right) * (pt.hw + 1.0);
    o.hw = pt.hw;
    o.col = mix(select(u.g1a.rgb, u.g2a.rgb, second), select(u.g1b.rgb, u.g2b.rgb, second), pt.g);
    return o;
}
@fragment
fn fs(v: V) -> @location(0) vec4f {
    let a = u.alpha * clamp(v.hw + 0.5 - abs(v.across), 0.0, 1.0);
    return vec4f(v.col * a, a);
}
`;
