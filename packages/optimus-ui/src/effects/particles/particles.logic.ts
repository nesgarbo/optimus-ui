/** Linear remap of `value` from [s1, e1] to [s2, e2], never below 0. */
export function remap(value: number, s1: number, e1: number, s2: number, e2: number): number {
    const r = ((value - s1) * (e2 - s2)) / (e1 - s1) + s2;
    return r > 0 ? r : 0;
}

/** Floats per particle in the GPU storage buffer: x y dx dy ox oy size alpha target magnet seed pad. */
export const PARTICLE_STRIDE = 12;

/** Initial GPU particle state, same distribution as the Canvas2D `Field.spawn`. Pure, pass `rand` for tests. */
export function seedParticles(n: number, w: number, h: number, baseSize: number, rand: () => number = Math.random): Float32Array {
    const a = new Float32Array(n * PARTICLE_STRIDE);
    for (let i = 0; i < n; i++) {
        const o = i * PARTICLE_STRIDE;
        a[o] = rand() * w;
        a[o + 1] = rand() * h;
        a[o + 2] = (rand() - 0.5) * 0.1;
        a[o + 3] = (rand() - 0.5) * 0.1;
        a[o + 6] = Math.floor(rand() * 2) + baseSize;
        a[o + 8] = Math.round((rand() * 0.6 + 0.1) * 10) / 10;
        a[o + 9] = 0.1 + rand() * 4;
    }
    return a;
}

const STRUCTS = /* wgsl */ `
struct P { x: f32, y: f32, dx: f32, dy: f32, ox: f32, oy: f32, size: f32, alpha: f32, tgt: f32, magnet: f32, seed: f32, pad: f32 }
struct U { w: f32, h: f32, k: f32, st: f32, ease: f32, sp: f32, vx: f32, vy: f32, mx: f32, my: f32, size: f32, frame: u32, color: vec4f, n: u32, still: f32, a: f32, b: f32 }
@group(0) @binding(0) var<uniform> u: U;
`;

/** Compute shader: drift, pointer parallax, edge fade and respawn for every particle. */
export const PARTICLES_COMPUTE_WGSL = /* wgsl */ `${STRUCTS}
@group(0) @binding(1) var<storage, read_write> ps: array<P>;
fn pcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn rnd(st: ptr<function, u32>) -> f32 { *st = pcg(*st); return f32(*st) / 4294967295.0; }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
    let i = gid.x;
    if (i >= u.n) { return; }
    var p = ps[i];
    let s = p.size;
    let edge = min(min(p.x + p.ox - s, u.w - p.x - p.ox - s), min(p.y + p.oy - s, u.h - p.y - p.oy - s));
    let r = max(edge / 20.0, 0.0);
    if (u.still > 0.5) { p.alpha = p.tgt * min(r, 1.0); }
    else if (r > 1.0) { p.alpha = min(p.tgt, p.alpha + 0.02 * max(u.k, 1.0)); }
    else { p.alpha = p.tgt * r; }
    p.x += (p.dx + u.vx) * u.sp * u.k;
    p.y += (p.dy + u.vy) * u.sp * u.k;
    let e = max(1.0, u.ease / max(u.k, 1.0));
    p.ox += (u.mx / (u.st / p.magnet) - p.ox) / e;
    p.oy += (u.my / (u.st / p.magnet) - p.oy) / e;
    if (p.x < -s || p.x > u.w + s || p.y < -s || p.y > u.h + s) {
        var st = i * 9781u + u.frame * 6271u + 1442695041u;
        p.x = rnd(&st) * u.w;
        p.y = rnd(&st) * u.h;
        p.dx = (rnd(&st) - 0.5) * 0.1;
        p.dy = (rnd(&st) - 0.5) * 0.1;
        p.size = floor(rnd(&st) * 2.0) + u.size;
        p.alpha = 0.0;
        p.tgt = round((rnd(&st) * 0.6 + 0.1) * 10.0) / 10.0;
        p.magnet = 0.1 + rnd(&st) * 4.0;
        p.ox = 0.0;
        p.oy = 0.0;
    }
    ps[i] = p;
}
`;

/** Render shader: one instanced quad per particle, antialiased disc, premultiplied alpha. */
export const PARTICLES_RENDER_WGSL = /* wgsl */ `${STRUCTS}
@group(0) @binding(1) var<storage, read> ps: array<P>;
struct V { @builtin(position) pos: vec4f, @location(0) local: vec2f, @location(1) radius: f32, @location(2) alpha: f32 }
@vertex
fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
    var q = array<vec2f, 6>(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1));
    let p = ps[ii];
    let ext = p.size + 1.0;
    let local = q[vi] * ext;
    let c = vec2f(p.x + p.ox, p.y + p.oy) + local;
    var o: V;
    o.pos = vec4f(c.x / u.w * 2.0 - 1.0, 1.0 - c.y / u.h * 2.0, 0.0, 1.0);
    o.local = local;
    o.radius = p.size;
    o.alpha = p.alpha;
    return o;
}
@fragment
fn fs(v: V) -> @location(0) vec4f {
    let a = clamp(v.radius + 0.5 - length(v.local), 0.0, 1.0) * v.alpha;
    return vec4f(u.color.rgb * a, a);
}
`;
