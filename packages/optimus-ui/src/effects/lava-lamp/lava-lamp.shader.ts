import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({ uColor: 'vec3f', uCursorColor: 'vec3f', uMouse: 'vec2f', uSize: 'f32', uBalls: 'f32', uCursorSize: 'f32', uClump: 'f32', uSpeed: 'f32' });

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec3 uColor;
uniform vec3 uCursorColor;
uniform vec2 uMouse;
uniform float uSize;
uniform float uBalls;
uniform float uCursorSize;
uniform float uClump;
uniform float uSpeed;
const float PI = 3.14159265359;
vec3 hash31(float p){ vec3 r = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973)); r += dot(r, r.yzx + 33.33); return fract(r); }
vec3 hash33(vec3 v){ vec3 p = fract(v * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float field(vec2 c, float r, vec2 p){ vec2 d = p - c; return r * r / dot(d, d); }
void main(){
    float scale = uSize / uResolution.y;
    vec2 coord = (gl_FragCoord.xy - uResolution * 0.5) * scale;
    vec2 mouse = (uMouse * uResolution - uResolution * 0.5) * scale;
    float m1 = 0.0;
    for (int i = 0; i < 50; i++){
        if (float(i) >= uBalls) break;
        vec3 h1 = hash31(float(i + 1));
        float st = h1.x * 2.0 * PI;
        float dtf = 0.1 * PI + h1.y * 0.3 * PI;
        float base = 5.0 + h1.y * 5.0;
        vec3 h2 = hash33(h1);
        float toggle = floor(h2.x * 2.0);
        float radius = 0.5 + h2.z * 1.5;
        float dt = uTime * uSpeed * dtf;
        float th = st + dt;
        vec2 pos = vec2(cos(th), sin(th + dt * toggle)) * base * uClump;
        m1 += field(pos, radius, coord);
    }
    float m2 = field(mouse, uCursorSize, coord);
    float total = m1 + m2;
    float f = smoothstep(-1.0, 1.0, (total - 1.3) / min(1.0, fwidth(total)));
    vec3 col = total > 0.0 ? uColor * (m1 / total) + uCursorColor * (m2 / total) : vec3(0.0);
    outColor = vec4(col * f, f);
}`;

const WGSL = `${uniformFns}
const PI = 3.14159265359;
fn hash31(p: f32) -> vec3f {
    var r = fract(vec3f(p) * vec3f(0.1031, 0.1030, 0.0973));
    r += dot(r, r.yzx + 33.33);
    return fract(r);
}
fn hash33(v: vec3f) -> vec3f {
    var p = fract(v * vec3f(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
}
fn field(c: vec2f, r: f32, p: vec2f) -> f32 {
    let d = p - c;
    return r * r / dot(d, d);
}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    let scale = uSize() / res.y;
    let coord = (uv * res - res * 0.5) * scale;
    let mouse = (uMouse() * res - res * 0.5) * scale;
    var m1 = 0.0;
    for (var i = 0; i < 50; i++) {
        if (f32(i) >= uBalls()) { break; }
        let h1 = hash31(f32(i + 1));
        let st = h1.x * 2.0 * PI;
        let dtf = 0.1 * PI + h1.y * 0.3 * PI;
        let base = 5.0 + h1.y * 5.0;
        let h2 = hash33(h1);
        let toggle = floor(h2.x * 2.0);
        let radius = 0.5 + h2.z * 1.5;
        let dt = uTime() * uSpeed() * dtf;
        let th = st + dt;
        let pos = vec2f(cos(th), sin(th + dt * toggle)) * base * uClump();
        m1 += field(pos, radius, coord);
    }
    let m2 = field(mouse, uCursorSize(), coord);
    let total = m1 + m2;
    let f = smoothstep(-1.0, 1.0, (total - 1.3) / min(1.0, fwidth(total)));
    var col = vec3f(0.0);
    if (total > 0.0) { col = uColor() * (m1 / total) + uCursorColor() * (m2 / total); }
    return vec4f(col * f, f);
}
`;

export const LAVA_LAMP_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
