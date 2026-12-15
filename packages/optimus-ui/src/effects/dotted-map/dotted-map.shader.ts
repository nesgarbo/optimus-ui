import { FxShader, fxUniforms, FxUniformType } from '@openng/optimus-ui/effects/core';
import { MAX_ROUTES } from './dotted-map.logic';

/**
 * Uniforms:
 *  - uLand, uBg: RGBA (not premultiplied) of the land dots and the background.
 *  - uLine: RGB of the connection lines.
 *  - uGeom: dot spacing in degrees, grid rows, texels per row, dot radius in grid steps.
 *  - uOpts: 1 for hexagon dots, 1 when animated, device pixel ratio, route count.
 *  - uRoute0..: start x, start y, end x, end y in map degrees (x from the west edge, y from the north edge).
 * The data texture holds the land flags of the dot grid (`landFlags`).
 */
const spec: Record<string, FxUniformType> = { uLand: 'vec4f', uBg: 'vec4f', uLine: 'vec3f', uGeom: 'vec4f', uOpts: 'vec4f' };
for (let i = 0; i < MAX_ROUTES; i++) spec[`uRoute${i}`] = 'vec4f';
const { names, wgsl: uniformFns } = fxUniforms(spec);
const ROUTE0 = names.indexOf('uRoute0');

// Route timing, in seconds, same as the Canvas2D version.
const DRAW = 2;
const HOLD = 1.6;
const FADE = 1.2;
const CYCLE = DRAW + HOLD + FADE;
/** Height of the arc above the higher end point, in map degrees (w * 0.0625 on a 360 degree wide map). */
const ARC = 22.5;

const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec4 uLand;
uniform vec4 uBg;
uniform vec3 uLine;
uniform vec4 uGeom;
uniform vec4 uOpts;
${Array.from({ length: MAX_ROUTES }, (_, i) => `uniform vec4 uRoute${i};`).join('\n')}
uniform sampler2D uData;

vec4 routeAt(int i){
${Array.from({ length: MAX_ROUTES }, (_, i) => `    if (i == ${i}) return uRoute${i};`).join('\n')}
    return vec4(0.0);
}
vec4 over(vec4 d, vec4 s){ return s + d * (1.0 - s.a); }
float cov(float d){ return clamp(0.5 - d, 0.0, 1.0); }
// Pointy-top hexagon, circumradius r.
float sdHex(vec2 p, float r){
    const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
    float ap = r * 0.866025404;
    vec2 q = abs(p.yx);
    q -= 2.0 * min(dot(k.xy, q), 0.0) * k.xy;
    q -= vec2(clamp(q.x, -k.z * ap, k.z * ap), ap);
    return length(q) * sign(q.y);
}
// Distance to the quadratic curve a, b, c, and the curve parameter of the closest point.
vec2 bez(vec2 pos, vec2 a0, vec2 b0, vec2 c0){
    vec2 a = b0 - a0;
    vec2 b = a0 - 2.0 * b0 + c0;
    vec2 c = a * 2.0;
    vec2 d = a0 - pos;
    float kk = 1.0 / dot(b, b);
    float kx = kk * dot(a, b);
    float ky = kk * (2.0 * dot(a, a) + dot(d, b)) / 3.0;
    float kz = kk * dot(d, a);
    float p = ky - kx * kx;
    float p3 = p * p * p;
    float q = kx * (2.0 * kx * kx - 3.0 * ky) + kz;
    float h = q * q + 4.0 * p3;
    float res;
    float tt;
    if (h >= 0.0) {
        h = sqrt(h);
        vec2 x = (vec2(h, -h) - q) / 2.0;
        vec2 w = sign(x) * pow(abs(x), vec2(1.0 / 3.0));
        float t = clamp(w.x + w.y - kx, 0.0, 1.0);
        vec2 e = d + (c + b * t) * t;
        res = dot(e, e);
        tt = t;
    } else {
        float z = sqrt(-p);
        float v = acos(clamp(q / (p * z * 2.0), -1.0, 1.0)) / 3.0;
        float m = cos(v);
        float n = sin(v) * 1.732050808;
        vec3 t = clamp(vec3(m + m, -n - m, n - m) * z - kx, 0.0, 1.0);
        vec2 e1 = d + (c + b * t.x) * t.x;
        vec2 e2 = d + (c + b * t.y) * t.y;
        float r1 = dot(e1, e1);
        float r2 = dot(e2, e2);
        if (r1 < r2) { res = r1; tt = t.x; } else { res = r2; tt = t.y; }
    }
    return vec2(sqrt(res), tt);
}
vec2 quadAt(vec2 a, vec2 b, vec2 c, float t){ float s = 1.0 - t; return s * s * a + 2.0 * s * t * b + t * t * c; }

vec4 landLayer(vec2 pm, float ppd){
    float stp = max(uGeom.x, 0.0001);
    vec2 m = pm / ppd;
    float r = floor(m.y / stp);
    if (r < 0.0 || r >= uGeom.y) return vec4(0.0);
    float shift = (int(r) & 1) == 1 ? 0.5 * stp : 0.0;
    float k = floor((m.x - shift) / stp);
    if (k < 0.0 || k >= uGeom.z) return vec4(0.0);
    if (texelFetch(uData, ivec2(int(k), int(r)), 0).r < 0.5) return vec4(0.0);
    vec2 d = m - vec2(shift + (k + 0.5) * stp, (r + 0.5) * stp);
    float rad = max(uGeom.w * stp, 0.2 * uOpts.z / ppd);
    float sd = uOpts.x > 0.5 ? sdHex(d, rad) : length(d) - rad;
    float a = cov(sd * ppd) * uLand.a;
    return vec4(uLand.rgb * a, a);
}

vec4 routeLayer(vec2 pm, float ppd, vec4 base){
    vec4 acc = base;
    float dpr = uOpts.z;
    float lw = max(dpr, uResolution.x * 0.0016);
    float dotPx = max(1.5 * dpr, uResolution.x * 0.003);
    bool anim = uOpts.y > 0.5 && uTime > 0.0;
    int count = int(uOpts.w);
    for (int i = 0; i < ${MAX_ROUTES}; i++) {
        if (i >= count) break;
        vec4 rt = routeAt(i);
        vec2 s = rt.xy * ppd;
        vec2 e = rt.zw * ppd;
        vec2 c = vec2((s.x + e.x) * 0.5, min(s.y, e.y) - ${f(ARC)} * ppd);
        float margin = dotPx * 5.0 + lw + 2.0;
        vec2 lo = min(min(s, e), c) - margin;
        vec2 hi = max(max(s, e), c) + margin;
        if (pm.x < lo.x || pm.y < lo.y || pm.x > hi.x || pm.y > hi.y) continue;
        float progress = 1.0;
        float alpha = 1.0;
        if (anim) {
            float local = uTime - float(i) * 0.5;
            if (local < 0.0) continue;
            float phase = mod(local, ${f(CYCLE)});
            progress = min(1.0, phase / ${f(DRAW)});
            progress = 1.0 - pow(1.0 - progress, 3.0);
            if (phase > ${f(DRAW + HOLD)}) alpha = 1.0 - (phase - ${f(DRAW + HOLD)}) / ${f(FADE)};
        }
        vec2 bz = bez(pm, s, c, e);
        float dist = bz.y > progress ? length(pm - quadAt(s, c, e, progress)) : bz.x;
        vec2 ch = e - s;
        float g = clamp(dot(pm - s, ch) / max(dot(ch, ch), 0.000001), 0.0, 1.0);
        float ga = min(min(g / 0.15, (1.0 - g) / 0.15), 1.0);
        float la = cov(dist - lw * 0.5) * ga * alpha;
        acc = over(acc, vec4(uLine * la, la));
        float da = cov(length(pm - s) - dotPx) * alpha;
        acc = over(acc, vec4(uLine * da, da));
        if (progress >= 1.0) {
            float ea = cov(length(pm - e) - dotPx) * alpha;
            acc = over(acc, vec4(uLine * ea, ea));
            if (anim) {
                float k = fract(uTime * 0.8 + float(i) * 0.3);
                float ra = cov(abs(length(pm - e) - dotPx * (1.0 + k * 4.0)) - lw * 0.5) * (1.0 - k) * 0.6 * alpha;
                acc = over(acc, vec4(uLine * ra, ra));
            }
        }
    }
    return acc;
}

void main(){
    float ppd = uResolution.x / 360.0;
    vec2 pm = vec2(uv.x, 1.0 - uv.y) * uResolution;
    vec4 acc = vec4(uBg.rgb * uBg.a, uBg.a);
    acc = over(acc, landLayer(pm, ppd));
    outColor = routeLayer(pm, ppd, acc);
}`;

const WGSL = `${uniformFns}
fn over(d: vec4f, s: vec4f) -> vec4f { return s + d * (1.0 - s.a); }
fn cov(d: f32) -> f32 { return clamp(0.5 - d, 0.0, 1.0); }
// Pointy-top hexagon, circumradius r.
fn sdHex(p: vec2f, r: f32) -> f32 {
    let k = vec3f(-0.866025404, 0.5, 0.577350269);
    let ap = r * 0.866025404;
    var q = abs(p.yx);
    q -= 2.0 * min(dot(k.xy, q), 0.0) * k.xy;
    q -= vec2f(clamp(q.x, -k.z * ap, k.z * ap), ap);
    return length(q) * sign(q.y);
}
// Distance to the quadratic curve a0, b0, c0, and the curve parameter of the closest point.
fn bez(pos: vec2f, a0: vec2f, b0: vec2f, c0: vec2f) -> vec2f {
    let a = b0 - a0;
    let b = a0 - 2.0 * b0 + c0;
    let c = a * 2.0;
    let d = a0 - pos;
    let kk = 1.0 / dot(b, b);
    let kx = kk * dot(a, b);
    let ky = kk * (2.0 * dot(a, a) + dot(d, b)) / 3.0;
    let kz = kk * dot(d, a);
    let p = ky - kx * kx;
    let p3 = p * p * p;
    let q = kx * (2.0 * kx * kx - 3.0 * ky) + kz;
    var h = q * q + 4.0 * p3;
    var res = 0.0;
    var tt = 0.0;
    if (h >= 0.0) {
        h = sqrt(h);
        let x = (vec2f(h, -h) - q) / 2.0;
        let w = sign(x) * pow(abs(x), vec2f(1.0 / 3.0));
        let t = clamp(w.x + w.y - kx, 0.0, 1.0);
        let e = d + (c + b * t) * t;
        res = dot(e, e);
        tt = t;
    } else {
        let z = sqrt(-p);
        let v = acos(clamp(q / (p * z * 2.0), -1.0, 1.0)) / 3.0;
        let m = cos(v);
        let n = sin(v) * 1.732050808;
        let t = clamp(vec3f(m + m, -n - m, n - m) * z - kx, vec3f(0.0), vec3f(1.0));
        let e1 = d + (c + b * t.x) * t.x;
        let e2 = d + (c + b * t.y) * t.y;
        let r1 = dot(e1, e1);
        let r2 = dot(e2, e2);
        if (r1 < r2) { res = r1; tt = t.x; } else { res = r2; tt = t.y; }
    }
    return vec2f(sqrt(res), tt);
}
fn quadAt(a: vec2f, b: vec2f, c: vec2f, t: f32) -> vec2f { let s = 1.0 - t; return s * s * a + 2.0 * s * t * b + t * t * c; }

fn landLayer(pm: vec2f, ppd: f32) -> vec4f {
    let stp = max(uGeom().x, 0.0001);
    let m = pm / ppd;
    let r = floor(m.y / stp);
    if (r < 0.0 || r >= uGeom().y) { return vec4f(0.0); }
    let shift = select(0.0, 0.5 * stp, (i32(r) & 1) == 1);
    let k = floor((m.x - shift) / stp);
    if (k < 0.0 || k >= uGeom().z) { return vec4f(0.0); }
    if (textureLoad(dataTex, vec2i(i32(k), i32(r)), 0).r < 0.5) { return vec4f(0.0); }
    let d = m - vec2f(shift + (k + 0.5) * stp, (r + 0.5) * stp);
    let rad = max(uGeom().w * stp, 0.2 * uOpts().z / ppd);
    var sd = length(d) - rad;
    if (uOpts().x > 0.5) { sd = sdHex(d, rad); }
    let a = cov(sd * ppd) * uLand().a;
    return vec4f(uLand().rgb * a, a);
}

fn routeLayer(pm: vec2f, ppd: f32, base: vec4f) -> vec4f {
    var acc = base;
    let dpr = uOpts().z;
    let res = uResolution();
    let lw = max(dpr, res.x * 0.0016);
    let dotPx = max(1.5 * dpr, res.x * 0.003);
    let anim = uOpts().y > 0.5 && uTime() > 0.0;
    let count = i32(uOpts().w);
    for (var i = 0; i < ${MAX_ROUTES}; i++) {
        if (i >= count) { break; }
        let rt = u.user[${ROUTE0} + u32(i)];
        let s = rt.xy * ppd;
        let e = rt.zw * ppd;
        let c = vec2f((s.x + e.x) * 0.5, min(s.y, e.y) - ${f(ARC)} * ppd);
        let margin = dotPx * 5.0 + lw + 2.0;
        let lo = min(min(s, e), c) - margin;
        let hi = max(max(s, e), c) + margin;
        if (pm.x < lo.x || pm.y < lo.y || pm.x > hi.x || pm.y > hi.y) { continue; }
        var progress = 1.0;
        var alpha = 1.0;
        if (anim) {
            let local = uTime() - f32(i) * 0.5;
            if (local < 0.0) { continue; }
            let phase = local % ${f(CYCLE)};
            progress = min(1.0, phase / ${f(DRAW)});
            progress = 1.0 - pow(1.0 - progress, 3.0);
            if (phase > ${f(DRAW + HOLD)}) { alpha = 1.0 - (phase - ${f(DRAW + HOLD)}) / ${f(FADE)}; }
        }
        let bz = bez(pm, s, c, e);
        var dist = bz.x;
        if (bz.y > progress) { dist = length(pm - quadAt(s, c, e, progress)); }
        let ch = e - s;
        let g = clamp(dot(pm - s, ch) / max(dot(ch, ch), 0.000001), 0.0, 1.0);
        let ga = min(min(g / 0.15, (1.0 - g) / 0.15), 1.0);
        let la = cov(dist - lw * 0.5) * ga * alpha;
        acc = over(acc, vec4f(uLine() * la, la));
        let da = cov(length(pm - s) - dotPx) * alpha;
        acc = over(acc, vec4f(uLine() * da, da));
        if (progress >= 1.0) {
            let ea = cov(length(pm - e) - dotPx) * alpha;
            acc = over(acc, vec4f(uLine() * ea, ea));
            if (anim) {
                let k = fract(uTime() * 0.8 + f32(i) * 0.3);
                let ra = cov(abs(length(pm - e) - dotPx * (1.0 + k * 4.0)) - lw * 0.5) * (1.0 - k) * 0.6 * alpha;
                acc = over(acc, vec4f(uLine() * ra, ra));
            }
        }
    }
    return acc;
}

fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    let ppd = res.x / 360.0;
    let pm = vec2f(uv.x, 1.0 - uv.y) * res;
    var acc = vec4f(uBg().rgb * uBg().a, uBg().a);
    acc = over(acc, landLayer(pm, ppd));
    return routeLayer(pm, ppd, acc);
}
`;

export const DOTTED_MAP_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL, texture: true };
