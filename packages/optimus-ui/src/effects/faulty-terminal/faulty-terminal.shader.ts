import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({
    uScale: 'f32',
    uGridMul: 'vec2f',
    uDigitSize: 'f32',
    uScanline: 'f32',
    uGlitch: 'f32',
    uFlicker: 'f32',
    uNoiseAmp: 'f32',
    uChroma: 'f32',
    uDither: 'f32',
    uCurvature: 'f32',
    uTint: 'vec3f',
    uMouseStrength: 'f32',
    uUseMouse: 'f32',
    uLoad: 'f32',
    uUseLoad: 'f32',
    uBrightness: 'f32',
    uOffset: 'f32'
});

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform float uScale;
uniform vec2 uGridMul;
uniform float uDigitSize;
uniform float uScanline;
uniform float uGlitch;
uniform float uFlicker;
uniform float uNoiseAmp;
uniform float uChroma;
uniform float uDither;
uniform float uCurvature;
uniform vec3 uTint;
uniform float uMouseStrength;
uniform float uUseMouse;
uniform float uLoad;
uniform float uUseLoad;
uniform float uBrightness;
uniform float uOffset;
float iTime;
float time;
float hash21(vec2 p){ p = fract(p * 234.56); p += dot(p, p + 34.56); return fract(p.x * p.y); }
float wave(vec2 p){ return sin(p.x * 10.0) * sin(p.y * (3.0 + sin(time * 0.090909))) + 0.2; }
mat2 rotate(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float fbm(vec2 p){
    p *= 1.1;
    float f = 0.0, amp = 0.5 * uNoiseAmp;
    f += amp * wave(p);
    p = rotate(time * 0.02) * p * 2.0; amp *= 0.454545;
    f += amp * wave(p);
    p = rotate(time * 0.02) * p * 2.0; amp *= 0.454545;
    f += amp * wave(p);
    return f;
}
float pattern(vec2 p){
    vec2 q = vec2(fbm(p + vec2(1.0)), fbm(rotate(0.1 * time) * p + vec2(1.0)));
    vec2 r = vec2(fbm(rotate(0.1) * q), fbm(q));
    return fbm(p + r);
}
float digit(vec2 p){
    vec2 grid = uGridMul * 15.0;
    vec2 s = floor(p * grid) / grid;
    p *= grid;
    float intensity = pattern(s * 0.1) * 1.3 - 0.03;
    if (uUseMouse > 0.5){
        float d = distance(s, uPointer * uScale);
        float infl = exp(-d * 8.0) * uMouseStrength * 10.0;
        intensity += infl + sin(d * 20.0 - iTime * 5.0) * 0.1 * infl;
    }
    if (uUseLoad > 0.5){
        float delay = fract(sin(dot(s, vec2(12.9898, 78.233))) * 43758.5453) * 0.8;
        intensity *= smoothstep(0.0, 1.0, clamp((uLoad - delay) / 0.2, 0.0, 1.0));
    }
    p = fract(p) * uDigitSize;
    float px5 = p.x * 5.0, py5 = (1.0 - p.y) * 5.0;
    float x = fract(px5), y = fract(py5);
    float i = floor(py5) - 2.0, j = floor(px5) - 2.0;
    float on = step(0.1, intensity - (i * i + j * j) * 0.0625);
    float b = on * (0.2 + y * 0.8) * (0.75 + x * 0.25);
    return step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0) * b;
}
float onOff(float a, float b, float c){ return step(c, sin(iTime + a * cos(iTime * b))) * uFlicker; }
float displace(vec2 look){
    float y = look.y - mod(iTime * 0.25, 1.0);
    float window = 1.0 / (1.0 + 50.0 * y * y);
    return sin(look.y * 20.0 + iTime) * 0.0125 * onOff(4.0, 2.0, 0.8) * (1.0 + cos(iTime * 60.0)) * window;
}
vec3 getColor(vec2 p){
    float bar = (step(mod(p.y + time * 20.0, 1.0), 0.2) * 0.4 + 1.0) * uScanline;
    float disp = displace(p);
    p.x += disp + disp * (uGlitch - 1.0);
    float middle = digit(p);
    const float o = 0.002;
    float sum = 0.0;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) sum += digit(p + vec2(float(a), float(b)) * o);
    return vec3(0.9) * middle + sum * 0.1 * bar;
}
void main(){
    iTime = uTime + uOffset;
    time = iTime * 0.333333;
    vec2 st = uv;
    if (uCurvature != 0.0){ vec2 c = st * 2.0 - 1.0; c *= 1.0 + uCurvature * dot(c, c); st = c * 0.5 + 0.5; }
    vec2 p = st * uScale;
    vec3 col = getColor(p);
    if (uChroma != 0.0){
        vec2 ca = vec2(uChroma) / uResolution;
        col.r = getColor(p + ca).r;
        col.b = getColor(p - ca).b;
    }
    col *= uTint * uBrightness;
    if (uDither > 0.0) col += (hash21(gl_FragCoord.xy) - 0.5) * (uDither * 0.003922);
    outColor = vec4(col, 1.0);
}`;

const WGSL = `${uniformFns}
var<private> iTime: f32;
var<private> time: f32;
fn fmod(x: f32, y: f32) -> f32 { return x - y * floor(x / y); }
fn hash21(p0: vec2f) -> f32 { var p = fract(p0 * 234.56); p += dot(p, p + 34.56); return fract(p.x * p.y); }
fn wave(p: vec2f) -> f32 { return sin(p.x * 10.0) * sin(p.y * (3.0 + sin(time * 0.090909))) + 0.2; }
fn rotate(a: f32) -> mat2x2f { let c = cos(a); let s = sin(a); return mat2x2f(c, -s, s, c); }
fn fbm(p0: vec2f) -> f32 {
    var p = p0 * 1.1;
    var f = 0.0;
    var amp = 0.5 * uNoiseAmp();
    f += amp * wave(p);
    p = rotate(time * 0.02) * p * 2.0;
    amp *= 0.454545;
    f += amp * wave(p);
    p = rotate(time * 0.02) * p * 2.0;
    amp *= 0.454545;
    f += amp * wave(p);
    return f;
}
fn pattern(p: vec2f) -> f32 {
    let q = vec2f(fbm(p + vec2f(1.0)), fbm(rotate(0.1 * time) * p + vec2f(1.0)));
    let r = vec2f(fbm(rotate(0.1) * q), fbm(q));
    return fbm(p + r);
}
fn digit(p0: vec2f) -> f32 {
    let grid = uGridMul() * 15.0;
    let s = floor(p0 * grid) / grid;
    var p = p0 * grid;
    var intensity = pattern(s * 0.1) * 1.3 - 0.03;
    if (uUseMouse() > 0.5) {
        let d = distance(s, uPointer() * uScale());
        let infl = exp(-d * 8.0) * uMouseStrength() * 10.0;
        intensity += infl + sin(d * 20.0 - iTime * 5.0) * 0.1 * infl;
    }
    if (uUseLoad() > 0.5) {
        let delay = fract(sin(dot(s, vec2f(12.9898, 78.233))) * 43758.5453) * 0.8;
        intensity *= smoothstep(0.0, 1.0, clamp((uLoad() - delay) / 0.2, 0.0, 1.0));
    }
    p = fract(p) * uDigitSize();
    let px5 = p.x * 5.0;
    let py5 = (1.0 - p.y) * 5.0;
    let x = fract(px5);
    let y = fract(py5);
    let i = floor(py5) - 2.0;
    let j = floor(px5) - 2.0;
    let lit = step(0.1, intensity - (i * i + j * j) * 0.0625);
    let b = lit * (0.2 + y * 0.8) * (0.75 + x * 0.25);
    return step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0) * b;
}
fn onOff(a: f32, b: f32, c: f32) -> f32 { return step(c, sin(iTime + a * cos(iTime * b))) * uFlicker(); }
fn displace(look: vec2f) -> f32 {
    let y = look.y - fmod(iTime * 0.25, 1.0);
    let win = 1.0 / (1.0 + 50.0 * y * y);
    return sin(look.y * 20.0 + iTime) * 0.0125 * onOff(4.0, 2.0, 0.8) * (1.0 + cos(iTime * 60.0)) * win;
}
fn getColor(p0: vec2f) -> vec3f {
    var p = p0;
    let bar = (step(fmod(p.y + time * 20.0, 1.0), 0.2) * 0.4 + 1.0) * uScanline();
    let disp = displace(p);
    p.x += disp + disp * (uGlitch() - 1.0);
    let middle = digit(p);
    var sum = 0.0;
    for (var a = -1; a <= 1; a++) {
        for (var b = -1; b <= 1; b++) {
            sum += digit(p + vec2f(f32(a), f32(b)) * 0.002);
        }
    }
    return vec3f(0.9 * middle + sum * 0.1 * bar);
}
fn effect(uv: vec2f) -> vec4f {
    iTime = uTime() + uOffset();
    time = iTime * 0.333333;
    var st = uv;
    if (uCurvature() != 0.0) {
        var c = st * 2.0 - vec2f(1.0);
        c *= 1.0 + uCurvature() * dot(c, c);
        st = c * 0.5 + vec2f(0.5);
    }
    let p = st * uScale();
    var col = getColor(p);
    if (uChroma() != 0.0) {
        let ca = vec2f(uChroma()) / uResolution();
        col.r = getColor(p + ca).r;
        col.b = getColor(p - ca).b;
    }
    col = col * uTint() * uBrightness();
    if (uDither() > 0.0) { col += vec3f((hash21(uv * uResolution()) - 0.5) * (uDither() * 0.003922)); }
    return vec4f(col, 1.0);
}
`;

export const FAULTY_TERMINAL_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
