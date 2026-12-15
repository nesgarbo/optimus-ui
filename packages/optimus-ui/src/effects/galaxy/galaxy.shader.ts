import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({
    uFocal: 'vec2f',
    uRotation: 'vec2f',
    uStarSpeed: 'f32',
    uDensity: 'f32',
    uHueShift: 'f32',
    uSpeed: 'f32',
    uGlow: 'f32',
    uSaturation: 'f32',
    uMouseRepulsion: 'f32',
    uTwinkle: 'f32',
    uRotationSpeed: 'f32',
    uRepulsionStrength: 'f32',
    uMouseActive: 'f32',
    uAutoCenterRepulsion: 'f32',
    uTransparent: 'f32'
});

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec2 uFocal;
uniform vec2 uRotation;
uniform float uStarSpeed;
uniform float uDensity;
uniform float uHueShift;
uniform float uSpeed;
uniform float uGlow;
uniform float uSaturation;
uniform float uMouseRepulsion;
uniform float uTwinkle;
uniform float uRotationSpeed;
uniform float uRepulsionStrength;
uniform float uMouseActive;
uniform float uAutoCenterRepulsion;
uniform float uTransparent;
#define NUM_LAYER 4.0
#define CUTOFF 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
#define PERIOD 3.0
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tri(float x){ return abs(fract(x) * 2.0 - 1.0); }
float tris(float x){ return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * fract(x) - 1.0)); }
float trisn(float x){ return 2.0 * tris(x) - 1.0; }
vec3 hsv2rgb(vec3 c){
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
float star(vec2 p, float flare){
    float d = length(p);
    float m = (0.05 * uGlow) / d;
    float rays = smoothstep(0.0, 1.0, 1.0 - abs(p.x * p.y * 1000.0));
    m += rays * flare * uGlow;
    p *= MAT45;
    rays = smoothstep(0.0, 1.0, 1.0 - abs(p.x * p.y * 1000.0));
    m += rays * 0.3 * flare * uGlow;
    return m * smoothstep(1.0, 0.2, d);
}
vec3 starLayer(vec2 p){
    vec3 col = vec3(0.0);
    vec2 gv = fract(p) - 0.5, id = floor(p);
    for (int y = -1; y <= 1; y++){
        for (int x = -1; x <= 1; x++){
            vec2 offset = vec2(float(x), float(y));
            vec2 si = id + offset;
            float seed = hash(si);
            float size = fract(seed * 345.32);
            float gloss = tri(uStarSpeed / (PERIOD * seed + 1.0));
            float flareSize = smoothstep(0.9, 1.0, size) * gloss;
            float red = smoothstep(CUTOFF, 1.0, hash(si + 1.0)) + CUTOFF;
            float blu = smoothstep(CUTOFF, 1.0, hash(si + 3.0)) + CUTOFF;
            float grn = min(red, blu) * seed;
            vec3 base = vec3(red, grn, blu);
            float hue = fract(atan(base.g - base.r, base.b - base.r) / 6.28318 + 0.5 + uHueShift / 360.0);
            float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
            base = hsv2rgb(vec3(hue, sat, max(max(base.r, base.g), base.b)));
            vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;
            float s = star(gv - offset - pad, flareSize);
            float tw = mix(1.0, trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0, uTwinkle);
            col += s * tw * size * base;
        }
    }
    return col;
}
void main(){
    vec2 focalPx = uFocal * uResolution;
    vec2 p = (uv * uResolution - focalPx) / uResolution.y;
    if (uAutoCenterRepulsion > 0.0){
        p += normalize(p) * (uAutoCenterRepulsion / (length(p) + 0.1)) * 0.05;
    } else if (uMouseRepulsion > 0.5){
        vec2 m = (uPointer * uResolution - focalPx) / uResolution.y;
        p += normalize(p - m) * (uRepulsionStrength / (length(p - m) + 0.1)) * 0.05 * uMouseActive;
    } else {
        p += (uPointer - 0.5) * 0.1 * uMouseActive;
    }
    float ar = uTime * uRotationSpeed;
    p = mat2(cos(ar), -sin(ar), sin(ar), cos(ar)) * p;
    p = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * p;
    vec3 col = vec3(0.0);
    for (float i = 0.0; i < 1.0; i += 1.0 / NUM_LAYER){
        float depth = fract(i + uStarSpeed * uSpeed);
        float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);
        col += starLayer(p * scale + i * 453.32) * depth * smoothstep(1.0, 0.9, depth);
    }
    float a = mix(1.0, smoothstep(0.0, 0.3, length(col)), uTransparent);
    outColor = vec4(col * a, a);
}`;

const WGSL = `${uniformFns}
const MAT45 = mat2x2f(0.7071, -0.7071, 0.7071, 0.7071);
const NUM_LAYER = 4.0;
const CUTOFF = 0.2;
const PERIOD = 3.0;
fn hash(p0: vec2f) -> f32 { var p = fract(p0 * vec2f(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
fn tri(x: f32) -> f32 { return abs(fract(x) * 2.0 - 1.0); }
fn tris(x: f32) -> f32 { return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * fract(x) - 1.0)); }
fn trisn(x: f32) -> f32 { return 2.0 * tris(x) - 1.0; }
fn hsv2rgb(c: vec3f) -> vec3f {
    let K = vec4f(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    let p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, vec3f(0.0), vec3f(1.0)), c.y);
}
fn star(p0: vec2f, flare: f32) -> f32 {
    var p = p0;
    let d = length(p);
    var m = (0.05 * uGlow()) / d;
    var rays = smoothstep(0.0, 1.0, 1.0 - abs(p.x * p.y * 1000.0));
    m += rays * flare * uGlow();
    p = p * MAT45;
    rays = smoothstep(0.0, 1.0, 1.0 - abs(p.x * p.y * 1000.0));
    m += rays * 0.3 * flare * uGlow();
    return m * smoothstep(1.0, 0.2, d);
}
fn starLayer(p: vec2f) -> vec3f {
    var col = vec3f(0.0);
    let gv = fract(p) - vec2f(0.5);
    let id = floor(p);
    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            let offset = vec2f(f32(x), f32(y));
            let si = id + offset;
            let seed = hash(si);
            let size = fract(seed * 345.32);
            let gloss = tri(uStarSpeed() / (PERIOD * seed + 1.0));
            let flareSize = smoothstep(0.9, 1.0, size) * gloss;
            let red = smoothstep(CUTOFF, 1.0, hash(si + vec2f(1.0))) + CUTOFF;
            let blu = smoothstep(CUTOFF, 1.0, hash(si + vec2f(3.0))) + CUTOFF;
            let grn = min(red, blu) * seed;
            var base = vec3f(red, grn, blu);
            let hue = fract(atan2(base.g - base.r, base.b - base.r) / 6.28318 + 0.5 + uHueShift() / 360.0);
            let sat = length(base - vec3f(dot(base, vec3f(0.299, 0.587, 0.114)))) * uSaturation();
            base = hsv2rgb(vec3f(hue, sat, max(max(base.r, base.g), base.b)));
            let pad = vec2f(tris(seed * 34.0 + uTime() * uSpeed() / 10.0), tris(seed * 38.0 + uTime() * uSpeed() / 30.0)) - vec2f(0.5);
            let s = star(gv - offset - pad, flareSize);
            let tw = mix(1.0, trisn(uTime() * uSpeed() + seed * 6.2831) * 0.5 + 1.0, uTwinkle());
            col += s * tw * size * base;
        }
    }
    return col;
}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    let focalPx = uFocal() * res;
    var p = (uv * res - focalPx) / res.y;
    if (uAutoCenterRepulsion() > 0.0) {
        p += normalize(p) * (uAutoCenterRepulsion() / (length(p) + 0.1)) * 0.05;
    } else if (uMouseRepulsion() > 0.5) {
        let m = (uPointer() * res - focalPx) / res.y;
        p += normalize(p - m) * (uRepulsionStrength() / (length(p - m) + 0.1)) * 0.05 * uMouseActive();
    } else {
        p += (uPointer() - vec2f(0.5)) * 0.1 * uMouseActive();
    }
    let ar = uTime() * uRotationSpeed();
    p = mat2x2f(cos(ar), -sin(ar), sin(ar), cos(ar)) * p;
    let r = uRotation();
    p = mat2x2f(r.x, -r.y, r.y, r.x) * p;
    var col = vec3f(0.0);
    for (var l = 0; l < 4; l++) {
        let i = f32(l) / NUM_LAYER;
        let depth = fract(i + uStarSpeed() * uSpeed());
        let scale = mix(20.0 * uDensity(), 0.5 * uDensity(), depth);
        col += starLayer(p * scale + vec2f(i * 453.32)) * depth * smoothstep(1.0, 0.9, depth);
    }
    let a = mix(1.0, smoothstep(0.0, 0.3, length(col)), uTransparent());
    return vec4f(col * a, a);
}
`;

export const GALAXY_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
