import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({ uHue: 'f32', uXOffset: 'f32', uSpeed: 'f32', uIntensity: 'f32', uSize: 'f32', uTransparent: 'f32' });

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform float uHue;
uniform float uXOffset;
uniform float uSpeed;
uniform float uIntensity;
uniform float uSize;
uniform float uTransparent;
vec3 hsv2rgb(vec3 c){
    vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    return c.z * mix(vec3(1.0), rgb, c.y);
}
float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 t = smoothstep(0.0, 1.0, f);
    return mix(mix(hash12(i), hash12(i + vec2(1, 0)), t.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), t.x), t.y);
}
float fbm(vec2 p){
    float v = 0.0, a = 0.5;
    const mat2 R = mat2(0.9004, -0.4350, 0.4350, 0.9004);
    for (int i = 0; i < 8; i++){ v += a * vnoise(p); p = R * p * 2.0; a *= 0.5; }
    return v;
}
void main(){
    vec2 p = 2.0 * uv - 1.0;
    p.x *= uResolution.x / uResolution.y;
    p.x += uXOffset;
    p += 2.0 * fbm(p * uSize + 0.8 * uTime * uSpeed) - 1.0;
    float dist = abs(p.x);
    vec3 base = hsv2rgb(vec3(uHue / 360.0, 0.7, 0.8));
    vec3 col = base * (mix(0.0, 0.07, hash11(uTime * uSpeed)) / dist) * uIntensity;
    float a = mix(1.0, clamp(1.0 - dist * 3.0, 0.0, 1.0), uTransparent);
    outColor = vec4(col * a, a);
}`;

const WGSL = `${uniformFns}
fn hsv2rgb(c: vec3f) -> vec3f {
    let x = c.x * 6.0 + vec3f(0.0, 4.0, 2.0);
    let m = x - 6.0 * floor(x / 6.0);
    let rgb = clamp(abs(m - 3.0) - 1.0, vec3f(0.0), vec3f(1.0));
    return c.z * mix(vec3f(1.0), rgb, c.y);
}
fn hash11(p0: f32) -> f32 {
    var p = fract(p0 * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
}
fn hash12(p: vec2f) -> f32 {
    var q = fract(vec3f(p.x, p.y, p.x) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
fn vnoise(p: vec2f) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let t = smoothstep(vec2f(0.0), vec2f(1.0), f);
    return mix(mix(hash12(i), hash12(i + vec2f(1.0, 0.0)), t.x), mix(hash12(i + vec2f(0.0, 1.0)), hash12(i + vec2f(1.0, 1.0)), t.x), t.y);
}
fn fbm(p0: vec2f) -> f32 {
    var p = p0;
    var v = 0.0;
    var a = 0.5;
    let R = mat2x2f(0.9004, -0.4350, 0.4350, 0.9004);
    for (var i = 0; i < 8; i++) {
        v += a * vnoise(p);
        p = R * p * 2.0;
        a *= 0.5;
    }
    return v;
}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    var p = 2.0 * uv - vec2f(1.0);
    p.x *= res.x / res.y;
    p.x += uXOffset();
    p += vec2f(2.0 * fbm(p * uSize() + vec2f(0.8 * uTime() * uSpeed())) - 1.0);
    let dist = abs(p.x);
    let base = hsv2rgb(vec3f(uHue() / 360.0, 0.7, 0.8));
    let col = base * (mix(0.0, 0.07, hash11(uTime() * uSpeed())) / dist) * uIntensity();
    let a = mix(1.0, clamp(1.0 - dist * 3.0, 0.0, 1.0), uTransparent());
    return vec4f(col * a, a);
}
`;

export const LIGHTNING_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
