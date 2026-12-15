import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const MAX_SCANS = 8;
const { names, wgsl: uniformFns } = fxUniforms({
    uSkew: 'vec2f',
    uTilt: 'f32',
    uYaw: 'f32',
    uLineThickness: 'f32',
    uLinesColor: 'vec3f',
    uScanColor: 'vec3f',
    uGridScale: 'f32',
    uLineStyle: 'f32',
    uLineJitter: 'f32',
    uScanOpacity: 'f32',
    uScanDirection: 'f32',
    uNoise: 'f32',
    uBloom: 'f32',
    uScanGlow: 'f32',
    uScanSoftness: 'f32',
    uPhaseTaper: 'f32',
    uScanDuration: 'f32',
    uScanDelay: 'f32',
    uScanStarts0: 'vec4f',
    uScanStarts1: 'vec4f',
    uScanCount: 'f32'
});

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec2 uSkew;
uniform float uTilt;
uniform float uYaw;
uniform float uLineThickness;
uniform vec3 uLinesColor;
uniform vec3 uScanColor;
uniform float uGridScale;
uniform float uLineStyle;
uniform float uLineJitter;
uniform float uScanOpacity;
uniform float uScanDirection;
uniform float uNoise;
uniform float uBloom;
uniform float uScanGlow;
uniform float uScanSoftness;
uniform float uPhaseTaper;
uniform float uScanDuration;
uniform float uScanDelay;
uniform vec4 uScanStarts0;
uniform vec4 uScanStarts1;
uniform float uScanCount;

float smoother01(float a, float b, float x){
    float t = clamp((x - a) / max(1e-5, (b - a)), 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}
// Anti-aliased grid line mask for a coordinate in grid units, honoring the dash and dot styles.
vec3 gridMask(vec2 g, float halfPx){
    vec2 f = fract(g);
    vec2 a = min(f, 1.0 - f);
    vec2 w = fwidth(g);
    float lx = 1.0 - smoothstep(halfPx * w.x, halfPx * w.x + w.x, a.x);
    float ly = 1.0 - smoothstep(halfPx * w.y, halfPx * w.y + w.y, a.y);
    if (uLineStyle > 0.5){
        if (uLineStyle < 1.5){
            lx *= step(fract(g.y * 4.0), 0.5);
            ly *= step(fract(g.x * 4.0), 0.5);
        } else {
            vec2 c = abs(fract(g * 6.0) - 0.5);
            vec2 fw = fwidth(g * 6.0);
            lx *= 1.0 - smoothstep(0.18, 0.18 + fw.y, c.y);
            ly *= 1.0 - smoothstep(0.18, 0.18 + fw.x, c.x);
        }
    }
    return vec3(lx, ly, 0.0);
}
float scanStart(int k){ vec4 a = uScanStarts0; vec4 b = uScanStarts1; int j = k & 3; return k < 4 ? a[j] : b[j]; }
float scanPhase(float t, float dur){
    float p = clamp(t / dur, 0.0, 1.0);
    if (uScanDirection > 0.5 && uScanDirection < 1.5) return 1.0 - p;
    if (uScanDirection > 1.5) return p < 0.5 ? p * 2.0 : 1.0 - (p - 0.5) * 2.0;
    return p;
}
void main(){
    vec2 p = (2.0 * uv * uResolution - uResolution) / uResolution.y;
    vec3 rd = normalize(vec3(p, 2.0));
    float cR = cos(uTilt), sR = sin(uTilt);
    rd.xy = mat2(cR, -sR, sR, cR) * rd.xy;
    float cY = cos(uYaw), sY = sin(uYaw);
    rd.xz = mat2(cY, -sY, sY, cY) * rd.xz;
    vec2 skew = clamp(uSkew, vec2(-0.7), vec2(0.7));
    rd.xy += skew * rd.z;

    float minT = 1e20;
    float gs = max(1e-5, uGridScale);
    vec2 gridUV = vec2(0.0);
    float hitIsY = 1.0;
    for (int i = 0; i < 4; i++){
        float isY = float(i < 2);
        float pos = mix(-0.2, 0.2, float(i)) * isY + mix(-0.5, 0.5, float(i - 2)) * (1.0 - isY);
        float t = pos / (isY * rd.y + (1.0 - isY) * rd.x);
        vec3 h = rd * t;
        h.xy += skew * 0.15 * smoothstep(0.0, 3.0, h.z);
        bool hit = t > 0.0 && t < minT;
        gridUV = hit ? mix(h.zy, h.xz, isY) / gs : gridUV;
        minT = hit ? t : minT;
        hitIsY = hit ? isY : hitIsY;
    }
    vec3 hp = rd * minT;
    float dist = length(hp);
    float jit = clamp(uLineJitter, 0.0, 1.0);
    if (jit > 0.0) gridUV += vec2(sin(gridUV.y * 2.7 + uTime * 1.8), cos(gridUV.x * 2.3 - uTime * 1.6)) * (0.15 * jit);
    float halfPx = max(0.0, uLineThickness) * 0.5;
    vec3 m1 = gridMask(gridUV, halfPx);
    float primary = max(m1.x, m1.y);

    vec2 g2 = (hitIsY > 0.5 ? hp.xz : hp.zy) / gs;
    if (jit > 0.0) g2 += vec2(cos(g2.y * 2.1 - uTime * 1.4), sin(g2.x * 2.5 + uTime * 1.7)) * (0.15 * jit);
    vec3 m2 = gridMask(g2, halfPx);
    float edgeX = min(abs(hp.x + 0.5), abs(hp.x - 0.5));
    float edgeY = min(abs(hp.y + 0.2), abs(hp.y - 0.2));
    float alt = max(m2.x, m2.y) * (1.0 - smoothstep(gs * 0.5, gs * 2.0, mix(edgeY, edgeX, hitIsY)));
    float lineMask = max(primary, alt);
    float fade = exp(-dist * 2.0);

    float dur = max(0.05, uScanDuration);
    float del = max(0.0, uScanDelay);
    float sigma = max(0.001, 0.18 * max(0.1, uScanGlow) * uScanSoftness);
    float sigmaA = sigma * 2.0;
    float taper = clamp(uPhaseTaper, 0.0, 0.49);
    float op = clamp(uScanOpacity, 0.0, 1.0);
    float pulse = 0.0, aura = 0.0;
    // Looping scan plus one scan per click.
    for (int i = 0; i <= ${MAX_SCANS}; i++){
        float ph;
        if (i == 0){
            if (uScanDirection > 1.5){
                float t2 = mod(max(0.0, uTime - del), 2.0 * dur);
                ph = t2 < dur ? t2 / dur : 1.0 - (t2 - dur) / dur;
            } else {
                ph = clamp((mod(uTime, dur + del) - del) / dur, 0.0, 1.0);
                if (uScanDirection > 0.5) ph = 1.0 - ph;
            }
        } else {
            if (float(i) > uScanCount) break;
            ph = scanPhase(uTime - scanStart(i - 1), dur);
        }
        float dz = abs(hp.z - ph * 2.0);
        float win = smoother01(0.0, taper, ph) * (1.0 - smoother01(1.0 - taper, 1.0, ph));
        pulse += exp(-0.5 * dz * dz / (sigma * sigma)) * win * op;
        aura += exp(-0.5 * dz * dz / (sigmaA * sigmaA)) * 0.25 * win * op;
    }
    vec3 color = uLinesColor * lineMask * fade + uScanColor * (pulse + aura);
    color += (fract(sin(dot(gl_FragCoord.xy + vec2(uTime * 123.4), vec2(12.9898, 78.233))) * 43758.5453123) - 0.5) * uNoise;
    color = clamp(color, 0.0, 1.0);
    float alpha = clamp(max(lineMask * fade, pulse), 0.0, 1.0);
    // Cheap bloom stand-in: a wider, dimmer line mask.
    vec3 wide = gridMask(gridUV, halfPx * 2.0);
    alpha = max(alpha, max(wide.x, wide.y) * fade * clamp(uBloom, 0.0, 1.0));
    outColor = vec4(color * alpha, alpha);
}`;

const WGSL = `${uniformFns}
const MAX_SCANS = 8;
fn smoother01(a: f32, b: f32, x: f32) -> f32 {
    let t = clamp((x - a) / max(0.00001, b - a), 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}
// Anti-aliased grid line mask (x lines, y lines) for a coordinate in grid units, honoring the dash and dot styles.
fn gridMask(g: vec2f, halfPx: f32) -> vec2f {
    let f = fract(g);
    let a = min(f, vec2f(1.0) - f);
    let w = fwidth(g);
    var lx = 1.0 - smoothstep(halfPx * w.x, halfPx * w.x + w.x, a.x);
    var ly = 1.0 - smoothstep(halfPx * w.y, halfPx * w.y + w.y, a.y);
    if (uLineStyle() > 0.5) {
        if (uLineStyle() < 1.5) {
            lx *= step(fract(g.y * 4.0), 0.5);
            ly *= step(fract(g.x * 4.0), 0.5);
        } else {
            let c = abs(fract(g * 6.0) - vec2f(0.5));
            let fw = fwidth(g * 6.0);
            lx *= 1.0 - smoothstep(0.18, 0.18 + fw.y, c.y);
            ly *= 1.0 - smoothstep(0.18, 0.18 + fw.x, c.x);
        }
    }
    return vec2f(lx, ly);
}
fn fmod(x: f32, y: f32) -> f32 { return x - y * floor(x / y); }
fn scanPhase(t: f32, dur: f32) -> f32 {
    let p = clamp(t / dur, 0.0, 1.0);
    if (uScanDirection() > 0.5 && uScanDirection() < 1.5) { return 1.0 - p; }
    if (uScanDirection() > 1.5) { return select(1.0 - (p - 0.5) * 2.0, p * 2.0, p < 0.5); }
    return p;
}
fn scanStart(k: i32) -> f32 {
    let a = uScanStarts0();
    let b = uScanStarts1();
    let j = u32(k) & 3u;
    return select(a[j], b[j], k >= 4);
}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    let p = (2.0 * uv * res - res) / res.y;
    var rd = normalize(vec3f(p, 2.0));
    let cR = cos(uTilt());
    let sR = sin(uTilt());
    rd = vec3f(mat2x2f(cR, -sR, sR, cR) * rd.xy, rd.z);
    let cY = cos(uYaw());
    let sY = sin(uYaw());
    let xz = mat2x2f(cY, -sY, sY, cY) * vec2f(rd.x, rd.z);
    rd = vec3f(xz.x, rd.y, xz.y);
    let skew = clamp(uSkew(), vec2f(-0.7), vec2f(0.7));
    rd = vec3f(rd.xy + skew * rd.z, rd.z);

    var minT = 1e20;
    let gs = max(0.00001, uGridScale());
    var gridUV = vec2f(0.0);
    var hitIsY = 1.0;
    for (var i = 0; i < 4; i++) {
        let isY = select(0.0, 1.0, i < 2);
        let pos = mix(-0.2, 0.2, f32(i)) * isY + mix(-0.5, 0.5, f32(i - 2)) * (1.0 - isY);
        let t = pos / (isY * rd.y + (1.0 - isY) * rd.x);
        var h = rd * t;
        h = vec3f(h.xy + skew * 0.15 * smoothstep(0.0, 3.0, h.z), h.z);
        if (t > 0.0 && t < minT) {
            gridUV = mix(h.zy, h.xz, isY) / gs;
            minT = t;
            hitIsY = isY;
        }
    }
    let hp = rd * minT;
    let dist = length(hp);
    let jit = clamp(uLineJitter(), 0.0, 1.0);
    if (jit > 0.0) { gridUV += vec2f(sin(gridUV.y * 2.7 + uTime() * 1.8), cos(gridUV.x * 2.3 - uTime() * 1.6)) * (0.15 * jit); }
    let halfPx = max(0.0, uLineThickness()) * 0.5;
    let m1 = gridMask(gridUV, halfPx);
    let primary = max(m1.x, m1.y);

    var g2 = select(hp.zy, hp.xz, hitIsY > 0.5) / gs;
    if (jit > 0.0) { g2 += vec2f(cos(g2.y * 2.1 - uTime() * 1.4), sin(g2.x * 2.5 + uTime() * 1.7)) * (0.15 * jit); }
    let m2 = gridMask(g2, halfPx);
    let edgeX = min(abs(hp.x + 0.5), abs(hp.x - 0.5));
    let edgeY = min(abs(hp.y + 0.2), abs(hp.y - 0.2));
    let alt = max(m2.x, m2.y) * (1.0 - smoothstep(gs * 0.5, gs * 2.0, mix(edgeY, edgeX, hitIsY)));
    let lineMask = max(primary, alt);
    let fade = exp(-dist * 2.0);
    let wide = gridMask(gridUV, halfPx * 2.0);

    let dur = max(0.05, uScanDuration());
    let del = max(0.0, uScanDelay());
    let sigma = max(0.001, 0.18 * max(0.1, uScanGlow()) * uScanSoftness());
    let sigmaA = sigma * 2.0;
    let taper = clamp(uPhaseTaper(), 0.0, 0.49);
    let op = clamp(uScanOpacity(), 0.0, 1.0);
    var pulse = 0.0;
    var aura = 0.0;
    // Looping scan plus one scan per click.
    for (var i = 0; i <= MAX_SCANS; i++) {
        var ph = 0.0;
        if (i == 0) {
            if (uScanDirection() > 1.5) {
                let t2 = fmod(max(0.0, uTime() - del), 2.0 * dur);
                ph = select(1.0 - (t2 - dur) / dur, t2 / dur, t2 < dur);
            } else {
                ph = clamp((fmod(uTime(), dur + del) - del) / dur, 0.0, 1.0);
                if (uScanDirection() > 0.5) { ph = 1.0 - ph; }
            }
        } else {
            if (f32(i) > uScanCount()) { break; }
            ph = scanPhase(uTime() - scanStart(i - 1), dur);
        }
        let dz = abs(hp.z - ph * 2.0);
        let win = smoother01(0.0, taper, ph) * (1.0 - smoother01(1.0 - taper, 1.0, ph));
        pulse += exp(-0.5 * dz * dz / (sigma * sigma)) * win * op;
        aura += exp(-0.5 * dz * dz / (sigmaA * sigmaA)) * 0.25 * win * op;
    }
    var color = uLinesColor() * lineMask * fade + uScanColor() * (pulse + aura);
    let fc = uv * res;
    color += vec3f((fract(sin(dot(fc + vec2f(uTime() * 123.4), vec2f(12.9898, 78.233))) * 43758.5453123) - 0.5) * uNoise());
    color = clamp(color, vec3f(0.0), vec3f(1.0));
    var alpha = clamp(max(lineMask * fade, pulse), 0.0, 1.0);
    alpha = max(alpha, max(wide.x, wide.y) * fade * clamp(uBloom(), 0.0, 1.0));
    return vec4f(color * alpha, alpha);
}
`;

export const GRIDSCAN_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
