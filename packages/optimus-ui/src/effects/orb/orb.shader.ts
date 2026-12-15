import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({ uHue: 'f32', uHover: 'f32', uRot: 'f32', uHoverIntensity: 'f32' });

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform float uHue;
uniform float uHover;
uniform float uRot;
uniform float uHoverIntensity;

vec3 adjustHue(vec3 c, float deg){
    float a = radians(deg);
    vec3 yiq = vec3(dot(c, vec3(0.299, 0.587, 0.114)), dot(c, vec3(0.596, -0.274, -0.322)), dot(c, vec3(0.211, -0.523, 0.312)));
    float i = yiq.y * cos(a) - yiq.z * sin(a);
    float q = yiq.y * sin(a) + yiq.z * cos(a);
    return vec3(yiq.x + 0.956 * i + 0.621 * q, yiq.x - 0.272 * i - 0.647 * q, yiq.x - 1.106 * i + 1.703 * q);
}
vec3 hash33(vec3 p3){
    p3 = fract(p3 * vec3(0.1031, 0.11369, 0.13787));
    p3 += dot(p3, p3.yxz + 19.19);
    return -1.0 + 2.0 * fract(vec3(p3.x + p3.y, p3.x + p3.z, p3.y + p3.z) * p3.zyx);
}
float snoise3(vec3 p){
    const float K1 = 0.333333333, K2 = 0.166666667;
    vec3 i = floor(p + (p.x + p.y + p.z) * K1);
    vec3 d0 = p - (i - (i.x + i.y + i.z) * K2);
    vec3 e = step(vec3(0.0), d0 - d0.yzx);
    vec3 i1 = e * (1.0 - e.zxy);
    vec3 i2 = 1.0 - e.zxy * (1.0 - e);
    vec3 d1 = d0 - (i1 - K2), d2 = d0 - (i2 - K1), d3 = d0 - 0.5;
    vec4 h = max(0.6 - vec4(dot(d0, d0), dot(d1, d1), dot(d2, d2), dot(d3, d3)), 0.0);
    vec4 n = h * h * h * h * vec4(dot(d0, hash33(i)), dot(d1, hash33(i + i1)), dot(d2, hash33(i + i2)), dot(d3, hash33(i + 1.0)));
    return dot(vec4(31.316), n);
}
const vec3 BASE1 = vec3(0.611765, 0.262745, 0.996078);
const vec3 BASE2 = vec3(0.298039, 0.760784, 0.913725);
const vec3 BASE3 = vec3(0.062745, 0.078431, 0.6);
const float INNER = 0.6;
float light1(float k, float att, float d){ return k / (1.0 + d * att); }
float light2(float k, float att, float d){ return k / (1.0 + d * d * att); }

vec4 draw(vec2 p){
    vec3 c1 = adjustHue(BASE1, uHue), c2 = adjustHue(BASE2, uHue), c3 = adjustHue(BASE3, uHue);
    float ang = atan(p.y, p.x);
    float len = length(p);
    float inv = len > 0.0 ? 1.0 / len : 0.0;
    float n0 = snoise3(vec3(p * 0.65, uTime * 0.5)) * 0.5 + 0.5;
    float r0 = mix(mix(INNER, 1.0, 0.4), mix(INNER, 1.0, 0.6), n0);
    float d0 = distance(p, (r0 * inv) * p);
    float v0 = light1(1.0, 10.0, d0) * smoothstep(r0 * 1.05, r0, len);
    float cl = cos(ang + uTime * 2.0) * 0.5 + 0.5;
    float a = -uTime;
    float v1 = light2(1.5, 5.0, distance(p, vec2(cos(a), sin(a)) * r0)) * light1(1.0, 50.0, d0);
    float v2 = smoothstep(1.0, mix(INNER, 1.0, n0 * 0.5), len);
    float v3 = smoothstep(INNER, mix(INNER, 1.0, 0.5), len);
    vec3 col = mix(c3, mix(c1, c2, cl), v0);
    col = clamp((col + v1) * v2 * v3, 0.0, 1.0);
    float m = max(max(col.r, col.g), col.b);
    return vec4(col / (m + 1e-5), m);
}
void main(){
    vec2 p = (uv - 0.5) * uResolution / min(uResolution.x, uResolution.y) * 2.0;
    float s = sin(uRot), c = cos(uRot);
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    p.x += uHover * uHoverIntensity * 0.1 * sin(p.y * 10.0 + uTime);
    p.y += uHover * uHoverIntensity * 0.1 * sin(p.x * 10.0 + uTime);
    vec4 r = draw(p);
    outColor = vec4(r.rgb * r.a, r.a);
}`;

const WGSL = `${uniformFns}
fn adjustHue(c: vec3f, deg: f32) -> vec3f {
    let a = radians(deg);
    let y = dot(c, vec3f(0.299, 0.587, 0.114));
    let i0 = dot(c, vec3f(0.596, -0.274, -0.322));
    let q0 = dot(c, vec3f(0.211, -0.523, 0.312));
    let i = i0 * cos(a) - q0 * sin(a);
    let q = i0 * sin(a) + q0 * cos(a);
    return vec3f(y + 0.956 * i + 0.621 * q, y - 0.272 * i - 0.647 * q, y - 1.106 * i + 1.703 * q);
}
fn hash33(p3in: vec3f) -> vec3f {
    var p3 = fract(p3in * vec3f(0.1031, 0.11369, 0.13787));
    p3 += dot(p3, p3.yxz + 19.19);
    return -1.0 + 2.0 * fract(vec3f(p3.x + p3.y, p3.x + p3.z, p3.y + p3.z) * p3.zyx);
}
fn snoise3(p: vec3f) -> f32 {
    let K1 = 0.333333333;
    let K2 = 0.166666667;
    let i = floor(p + (p.x + p.y + p.z) * K1);
    let d0 = p - (i - (i.x + i.y + i.z) * K2);
    let e = step(vec3f(0.0), d0 - d0.yzx);
    let i1 = e * (1.0 - e.zxy);
    let i2 = 1.0 - e.zxy * (1.0 - e);
    let d1 = d0 - (i1 - K2);
    let d2 = d0 - (i2 - K1);
    let d3 = d0 - 0.5;
    let h = max(vec4f(0.6) - vec4f(dot(d0, d0), dot(d1, d1), dot(d2, d2), dot(d3, d3)), vec4f(0.0));
    let n = h * h * h * h * vec4f(dot(d0, hash33(i)), dot(d1, hash33(i + i1)), dot(d2, hash33(i + i2)), dot(d3, hash33(i + 1.0)));
    return dot(vec4f(31.316), n);
}
const BASE1 = vec3f(0.611765, 0.262745, 0.996078);
const BASE2 = vec3f(0.298039, 0.760784, 0.913725);
const BASE3 = vec3f(0.062745, 0.078431, 0.6);
const INNER = 0.6;
fn light1(k: f32, att: f32, d: f32) -> f32 { return k / (1.0 + d * att); }
fn light2(k: f32, att: f32, d: f32) -> f32 { return k / (1.0 + d * d * att); }
fn draw(p: vec2f) -> vec4f {
    let c1 = adjustHue(BASE1, uHue());
    let c2 = adjustHue(BASE2, uHue());
    let c3 = adjustHue(BASE3, uHue());
    let ang = atan2(p.y, p.x);
    let len = length(p);
    var inv = 0.0;
    if (len > 0.0) { inv = 1.0 / len; }
    let t = uTime();
    let n0 = snoise3(vec3f(p * 0.65, t * 0.5)) * 0.5 + 0.5;
    let r0 = mix(mix(INNER, 1.0, 0.4), mix(INNER, 1.0, 0.6), n0);
    let d0 = distance(p, (r0 * inv) * p);
    let v0 = light1(1.0, 10.0, d0) * smoothstep(r0 * 1.05, r0, len);
    let cl = cos(ang + t * 2.0) * 0.5 + 0.5;
    let a = -t;
    let v1 = light2(1.5, 5.0, distance(p, vec2f(cos(a), sin(a)) * r0)) * light1(1.0, 50.0, d0);
    let v2 = smoothstep(1.0, mix(INNER, 1.0, n0 * 0.5), len);
    let v3 = smoothstep(INNER, mix(INNER, 1.0, 0.5), len);
    var col = mix(c3, mix(c1, c2, cl), v0);
    col = clamp((col + v1) * v2 * v3, vec3f(0.0), vec3f(1.0));
    let m = max(max(col.r, col.g), col.b);
    return vec4f(col / (m + 0.00001), m);
}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    var p = (uv - vec2f(0.5)) * res / min(res.x, res.y) * 2.0;
    let s = sin(uRot());
    let c = cos(uRot());
    p = vec2f(c * p.x - s * p.y, s * p.x + c * p.y);
    p.x += uHover() * uHoverIntensity() * 0.1 * sin(p.y * 10.0 + uTime());
    p.y += uHover() * uHoverIntensity() * 0.1 * sin(p.x * 10.0 + uTime());
    let r = draw(p);
    return vec4f(r.rgb * r.a, r.a);
}
`;

export const ORB_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
