import { ARC_STRIDE, ARCS_AT, DATA_SLOTS, DATA_WIDTH, MARKERS_AT, SEGMENTS } from './globe-pack';

/**
 * One full-screen fragment shader draws the whole globe: a ray-sphere hit gives the surface normal, and from it
 * the lighting, the rim glow, the land (dots and a faint fill, from a smoothed 1 degree mask), the pulse rings,
 * the arcs (distance to the projected polylines) and the markers. See `globe-pack.ts` for the data block.
 *
 * WGSL is the main source. `SPHERE_GLSL` is the WebGL2 fallback and the ONLY thing to delete (with
 * `globe-gl2.ts`) the day WebGPU is everywhere. Keep both in step: same maths, same names.
 */

export const SPHERE_WGSL = /* wgsl */ `
const PI: f32 = 3.14159265;
const TAU: f32 = 6.28318531;
const MARKERS_AT: i32 = ${MARKERS_AT};
const ARCS_AT: i32 = ${ARCS_AT};
const ARC_STRIDE: i32 = ${ARC_STRIDE};
const SEG: i32 = ${SEGMENTS};

@group(0) @binding(0) var<uniform> D: array<vec4f, ${DATA_SLOTS}>;
@group(0) @binding(1) var landTex: texture_2d<f32>;
@group(0) @binding(2) var landSmp: sampler;

struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> VOut {
    let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
    var o: VOut;
    o.uv = p;
    o.pos = vec4f(p * 2.0 - 1.0, 0.0, 1.0);
    return o;
}

fn over(dst: vec4f, rgb: vec3f, a: f32) -> vec4f {
    return vec4f(rgb * a + dst.rgb * (1.0 - a), a + dst.a * (1.0 - a));
}

fn landAt(lat: f32, lng: f32) -> f32 {
    return textureSampleLevel(landTex, landSmp, vec2f(lng / TAU + 0.5, 0.5 - lat / PI), 0.0).r;
}

@fragment fn fs(in: VOut) -> @location(0) vec4f {
    let fr = D[0];
    let res = fr.yz;
    let rpx = fr.w;
    let time = fr.x;
    let rot = D[1];
    let baseC = D[2];
    let landC = D[3];
    let haloC = D[4];
    let tintC = D[5];
    let markC = D[6];
    let dots = D[7];
    let atmo = D[8];
    let cnt = D[9];
    let ringP = D[10];
    let L = D[11].xyz;

    let q = (in.uv * res - res * 0.5) / rpx;
    let len = length(q);
    var col = vec4f(0.0);

    // Halo behind the sphere, fading out to the edge of the atmosphere.
    if (haloC.w > 0.0) {
        let t = clamp((len - 0.98) / (atmo.x + 0.02), 0.0, 1.0);
        col = over(col, haloC.rgb, haloC.w * (1.0 - t) * (1.0 - t));
    }

    // Sphere. Edge coverage is one pixel wide.
    let edge = clamp((1.0 - len) * rpx + 0.5, 0.0, 1.0);
    if (edge > 0.0) {
        let z = sqrt(max(0.0, 1.0 - len * len));
        let n = vec3f(q, z);
        // View space back to globe space (the inverse of the view rotation).
        let gy = n.y * rot.z + n.z * rot.w;
        let gz1 = n.z * rot.z - n.y * rot.w;
        let p = vec3f(n.x * rot.x + gz1 * rot.y, gy, gz1 * rot.x - n.x * rot.y);
        let lat = asin(clamp(p.y, -1.0, 1.0));
        let lng = atan2(p.x, p.z);
        let ndl = dot(n, L);

        // Body: darker towards the limb and away from the light, tinted on the lit side.
        var c = baseC.rgb;
        c = mix(mix(c, vec3f(0.0), atmo.z), c, smoothstep(-0.3, 0.6, ndl));
        c = mix(c, tintC.rgb, tintC.w * smoothstep(0.3, 1.0, ndl));

        // Land: smooth the mask with the pixel size so the coast stays clean at any zoom.
        let aaV = clamp(0.17 / (rpx * max(z, 0.2) * 0.01745), 0.04, 0.5);
        let m = smoothstep(0.5 - aaV, 0.5 + aaV, landAt(lat, lng));
        if (baseC.w > 0.0) {
            let hv = normalize(L + vec3f(0.0, 0.0, 1.0));
            c += vec3f(1.0) * pow(max(dot(n, hv), 0.0), 48.0) * baseC.w * (1.0 - m);
        }
        c = mix(c, landC.rgb, dots.z * landC.w * m);

        // Land dots on a latitude lattice. Only the nearest dot can reach this pixel.
        let sp = dots.y;
        let row = round(lat / sp);
        let dLat = row * sp;
        if (abs(dLat) < PI * 0.5) {
            let cosL = cos(dLat);
            let cols = max(1.0, round(TAU * cosL / sp));
            let dLng = round(lng / TAU * cols) * TAU / cols;
            let center = vec3f(cosL * sin(dLng), sin(dLat), cosL * cos(dLng));
            let rad = clamp(max(dots.x, 0.5 / rpx), 0.0, sp * 0.45);
            let aa = 0.75 / (rpx * max(z, 0.25));
            let cover = 1.0 - smoothstep(rad - aa, rad + aa, length(p - center));
            let on = smoothstep(0.4, 0.6, landAt(dLat, dLng));
            let litK = (1.0 - atmo.w) + atmo.w * max(ndl, 0.0);
            let alpha = landC.w * select(1.0, 0.3 + 0.7 * litK, dots.w > 0.5);
            c = mix(c, landC.rgb, cover * on * alpha);
        }

        // Atmosphere glow at the limb, stronger on the lit side.
        let rim = pow(1.0 - z, 3.0) * atmo.y * (0.35 + 0.65 * smoothstep(-0.4, 0.8, ndl));
        c = mix(c, haloC.rgb, clamp(rim, 0.0, 1.0));

        // Pulse rings at the end of the arcs, on the surface.
        let nArcs = i32(cnt.y);
        let nRings = i32(cnt.w);
        for (var a = 0; a < nArcs; a++) {
            let base = ARCS_AT + a * ARC_STRIDE;
            let rg = D[base + 3];
            if (rg.w < 0.0 || nRings == 0) { continue; }
            let ang = acos(clamp(dot(n, rg.xyz), -1.0, 1.0));
            let colA = D[base + 1].rgb;
            for (var k = 0; k < nRings; k++) {
                let kk = rg.w - f32(k) * 0.18;
                if (kk <= 0.0) { continue; }
                let dpx = abs(ang - kk * ringP.x) * rpx * clamp(z, 0.3, 1.0);
                let hw = ringP.y * 0.5;
                let cv = 1.0 - smoothstep(hw - 0.5, hw + 0.5, dpx);
                c = mix(c, colA, cv * max(0.0, 1.0 - kk) * 0.8);
            }
        }
        col = over(col, c, edge);
    }

    // Arcs: distance to the projected polylines, visible unless hidden behind the sphere.
    let nArcs2 = i32(cnt.y);
    let lw = cnt.z * 0.5 / rpx;
    let aq = 0.75 / rpx;
    for (var a = 0; a < nArcs2; a++) {
        let base = ARCS_AT + a * ARC_STRIDE;
        let head = D[base];
        if (head.w < 0.5) { continue; }
        let bb = D[base + 2];
        let mg = lw + aq;
        if (q.x < bb.x - mg || q.x > bb.z + mg || q.y < bb.y - mg || q.y > bb.w + mg) { continue; }
        var best = 0.0;
        var p0 = D[base + 4];
        for (var i = 0; i < SEG; i++) {
            let p1 = D[base + 5 + i];
            let ab = p1.xy - p0.xy;
            let ap = q - p0.xy;
            let h = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
            let dist = length(ap - ab * h);
            if (dist < mg) {
                let zz = mix(p0.z, p1.z, h);
                if (zz > 0.0 || len > 1.0) {
                    let tt = mix(p0.w, p1.w, h);
                    var al = head.z * (1.0 - smoothstep(lw * 0.75 - aq, lw * 0.75 + aq, dist));
                    if (tt >= head.y && tt <= head.x) {
                        let trail = (tt - head.y) / max(head.x - head.y, 0.0001) * 0.95;
                        al = max(al, trail * (1.0 - smoothstep(lw - aq, lw + aq, dist)));
                    }
                    best = max(best, al);
                }
            }
            p0 = p1;
        }
        if (best > 0.0) { col = over(col, D[base + 1].rgb, best); }
    }

    // Markers: a dot and a pulsing ring, in screen space.
    let nMarkers = i32(cnt.x);
    for (var i = 0; i < nMarkers; i++) {
        let mk = D[MARKERS_AT + i];
        if (mk.w <= 0.0) { continue; }
        let dpx = length(q - mk.xy) * rpx;
        let ph = fract(time * 0.6 + f32(i) * 0.37);
        let rr = mk.w * (1.0 + ph * 2.4);
        if (dpx > rr + 2.0) { continue; }
        let hw = ringP.y * 0.5;
        let ringCv = 1.0 - smoothstep(hw - 0.5, hw + 0.5, abs(dpx - rr));
        col = over(col, markC.rgb, ringCv * (1.0 - ph) * 0.6 * mk.z);
        col = over(col, markC.rgb, (1.0 - smoothstep(mk.w - 0.5, mk.w + 0.5, dpx)) * 0.95);
    }
    return col;
}
`;

export const SPHERE_GLSL = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 uv;
out vec4 outColor;
uniform sampler2D uLand;
uniform sampler2D uData;
#define PI 3.14159265
#define TAU 6.28318531
#define MARKERS_AT ${MARKERS_AT}
#define ARCS_AT ${ARCS_AT}
#define ARC_STRIDE ${ARC_STRIDE}
#define SEG ${SEGMENTS}

vec4 D(int i){ return texelFetch(uData, ivec2(i & ${DATA_WIDTH - 1}, i >> ${Math.log2(DATA_WIDTH)}), 0); }
vec4 over(vec4 dst, vec3 rgb, float a){ return vec4(rgb * a + dst.rgb * (1.0 - a), a + dst.a * (1.0 - a)); }
float landAt(float lat, float lng){ return texture(uLand, vec2(lng / TAU + 0.5, 0.5 - lat / PI)).r; }

void main(){
    vec4 fr = D(0);
    vec2 res = fr.yz;
    float rpx = fr.w;
    float time = fr.x;
    vec4 rot = D(1);
    vec4 baseC = D(2);
    vec4 landC = D(3);
    vec4 haloC = D(4);
    vec4 tintC = D(5);
    vec4 markC = D(6);
    vec4 dots = D(7);
    vec4 atmo = D(8);
    vec4 cnt = D(9);
    vec4 ringP = D(10);
    vec3 L = D(11).xyz;

    vec2 q = (uv * res - res * 0.5) / rpx;
    float len = length(q);
    vec4 col = vec4(0.0);

    if (haloC.w > 0.0) {
        float t = clamp((len - 0.98) / (atmo.x + 0.02), 0.0, 1.0);
        col = over(col, haloC.rgb, haloC.w * (1.0 - t) * (1.0 - t));
    }

    float edge = clamp((1.0 - len) * rpx + 0.5, 0.0, 1.0);
    if (edge > 0.0) {
        float z = sqrt(max(0.0, 1.0 - len * len));
        vec3 n = vec3(q, z);
        float gy = n.y * rot.z + n.z * rot.w;
        float gz1 = n.z * rot.z - n.y * rot.w;
        vec3 p = vec3(n.x * rot.x + gz1 * rot.y, gy, gz1 * rot.x - n.x * rot.y);
        float lat = asin(clamp(p.y, -1.0, 1.0));
        float lng = atan(p.x, p.z);
        float ndl = dot(n, L);

        vec3 c = baseC.rgb;
        c = mix(mix(c, vec3(0.0), atmo.z), c, smoothstep(-0.3, 0.6, ndl));
        c = mix(c, tintC.rgb, tintC.w * smoothstep(0.3, 1.0, ndl));

        float aaV = clamp(0.17 / (rpx * max(z, 0.2) * 0.01745), 0.04, 0.5);
        float m = smoothstep(0.5 - aaV, 0.5 + aaV, landAt(lat, lng));
        if (baseC.w > 0.0) {
            vec3 hv = normalize(L + vec3(0.0, 0.0, 1.0));
            c += vec3(1.0) * pow(max(dot(n, hv), 0.0), 48.0) * baseC.w * (1.0 - m);
        }
        c = mix(c, landC.rgb, dots.z * landC.w * m);

        float sp = dots.y;
        float row = round(lat / sp);
        float dLat = row * sp;
        if (abs(dLat) < PI * 0.5) {
            float cosL = cos(dLat);
            float cols = max(1.0, round(TAU * cosL / sp));
            float dLng = round(lng / TAU * cols) * TAU / cols;
            vec3 center = vec3(cosL * sin(dLng), sin(dLat), cosL * cos(dLng));
            float rad = clamp(max(dots.x, 0.5 / rpx), 0.0, sp * 0.45);
            float aa = 0.75 / (rpx * max(z, 0.25));
            float cover = 1.0 - smoothstep(rad - aa, rad + aa, length(p - center));
            float on = smoothstep(0.4, 0.6, landAt(dLat, dLng));
            float litK = (1.0 - atmo.w) + atmo.w * max(ndl, 0.0);
            float alpha = landC.w * (dots.w > 0.5 ? 0.3 + 0.7 * litK : 1.0);
            c = mix(c, landC.rgb, cover * on * alpha);
        }

        float rim = pow(1.0 - z, 3.0) * atmo.y * (0.35 + 0.65 * smoothstep(-0.4, 0.8, ndl));
        c = mix(c, haloC.rgb, clamp(rim, 0.0, 1.0));

        int nArcs = int(cnt.y);
        int nRings = int(cnt.w);
        for (int a = 0; a < nArcs; a++) {
            int base = ARCS_AT + a * ARC_STRIDE;
            vec4 rg = D(base + 3);
            if (rg.w < 0.0 || nRings == 0) { continue; }
            float ang = acos(clamp(dot(n, rg.xyz), -1.0, 1.0));
            vec3 colA = D(base + 1).rgb;
            for (int k = 0; k < nRings; k++) {
                float kk = rg.w - float(k) * 0.18;
                if (kk <= 0.0) { continue; }
                float dpx = abs(ang - kk * ringP.x) * rpx * clamp(z, 0.3, 1.0);
                float hw = ringP.y * 0.5;
                float cv = 1.0 - smoothstep(hw - 0.5, hw + 0.5, dpx);
                c = mix(c, colA, cv * max(0.0, 1.0 - kk) * 0.8);
            }
        }
        col = over(col, c, edge);
    }

    int nArcs2 = int(cnt.y);
    float lw = cnt.z * 0.5 / rpx;
    float aq = 0.75 / rpx;
    for (int a = 0; a < nArcs2; a++) {
        int base = ARCS_AT + a * ARC_STRIDE;
        vec4 head = D(base);
        if (head.w < 0.5) { continue; }
        vec4 bb = D(base + 2);
        float mg = lw + aq;
        if (q.x < bb.x - mg || q.x > bb.z + mg || q.y < bb.y - mg || q.y > bb.w + mg) { continue; }
        float best = 0.0;
        vec4 p0 = D(base + 4);
        for (int i = 0; i < SEG; i++) {
            vec4 p1 = D(base + 5 + i);
            vec2 ab = p1.xy - p0.xy;
            vec2 ap = q - p0.xy;
            float h = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
            float dist = length(ap - ab * h);
            if (dist < mg) {
                float zz = mix(p0.z, p1.z, h);
                if (zz > 0.0 || len > 1.0) {
                    float tt = mix(p0.w, p1.w, h);
                    float al = head.z * (1.0 - smoothstep(lw * 0.75 - aq, lw * 0.75 + aq, dist));
                    if (tt >= head.y && tt <= head.x) {
                        float trail = (tt - head.y) / max(head.x - head.y, 0.0001) * 0.95;
                        al = max(al, trail * (1.0 - smoothstep(lw - aq, lw + aq, dist)));
                    }
                    best = max(best, al);
                }
            }
            p0 = p1;
        }
        if (best > 0.0) { col = over(col, D(base + 1).rgb, best); }
    }

    int nMarkers = int(cnt.x);
    for (int i = 0; i < nMarkers; i++) {
        vec4 mk = D(MARKERS_AT + i);
        if (mk.w <= 0.0) { continue; }
        float dpx = length(q - mk.xy) * rpx;
        float ph = fract(time * 0.6 + float(i) * 0.37);
        float rr = mk.w * (1.0 + ph * 2.4);
        if (dpx > rr + 2.0) { continue; }
        float hw = ringP.y * 0.5;
        float ringCv = 1.0 - smoothstep(hw - 0.5, hw + 0.5, abs(dpx - rr));
        col = over(col, markC.rgb, ringCv * (1.0 - ph) * 0.6 * mk.z);
        col = over(col, markC.rgb, (1.0 - smoothstep(mk.w - 0.5, mk.w + 0.5, dpx)) * 0.95);
    }
    outColor = col;
}`;

export const SPHERE_GLSL_VERTEX = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    uv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
