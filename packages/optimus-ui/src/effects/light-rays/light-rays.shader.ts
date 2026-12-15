import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({
    uAnchor: 'vec2f',
    uDir: 'vec2f',
    uColor: 'vec3f',
    uSpeed: 'f32',
    uSpread: 'f32',
    uLength: 'f32',
    uPulsating: 'f32',
    uFade: 'f32',
    uSaturation: 'f32',
    uMouseInfluence: 'f32',
    uNoise: 'f32',
    uDistortion: 'f32'
});

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec2 uAnchor;
uniform vec2 uDir;
uniform vec3 uColor;
uniform float uSpeed;
uniform float uSpread;
uniform float uLength;
uniform float uPulsating;
uniform float uFade;
uniform float uSaturation;
uniform float uMouseInfluence;
uniform float uNoise;
uniform float uDistortion;
float rnd(vec2 st){ return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453123); }
float rayStrength(vec2 src, vec2 refDir, vec2 coord, float seedA, float seedB, float speed){
    vec2 d = coord - src;
    float cosA = dot(normalize(d), refDir);
    float ang = cosA + uDistortion * sin(uTime * 2.0 + length(d) * 0.01) * 0.2;
    float spread = pow(max(ang, 0.0), 1.0 / max(uSpread, 0.001));
    float dist = length(d);
    float unit = max(uResolution.x, uResolution.y);
    float maxD = unit * uLength;
    float lenFall = clamp((maxD - dist) / maxD, 0.0, 1.0);
    float fadeMax = unit * uFade;
    float fadeFall = clamp((fadeMax - dist) / fadeMax, 0.5, 1.0);
    float pulse = uPulsating > 0.5 ? (0.8 + 0.2 * sin(uTime * speed * 3.0)) : 1.0;
    float base = clamp((0.45 + 0.15 * sin(ang * seedA + uTime * speed)) + (0.3 + 0.2 * cos(-ang * seedB + uTime * speed)), 0.0, 1.0);
    return base * lenFall * fadeFall * spread * pulse;
}
void main(){
    vec2 coord = vec2(uv.x, 1.0 - uv.y) * uResolution;
    vec2 src = uAnchor * uResolution;
    vec2 dir = uDir;
    if (uMouseInfluence > 0.0){
        vec2 m = vec2(uPointer.x, 1.0 - uPointer.y) * uResolution;
        dir = normalize(mix(uDir, normalize(m - src), uMouseInfluence));
    }
    float r1 = rayStrength(src, dir, coord, 36.2214, 21.11349, 1.5 * uSpeed);
    float r2 = rayStrength(src, dir, coord, 22.3991, 18.0234, 1.1 * uSpeed);
    vec4 c = vec4(1.0) * (r1 * 0.5 + r2 * 0.4);
    if (uNoise > 0.0) c.rgb *= 1.0 - uNoise + uNoise * rnd(coord * 0.01 + uTime * 0.1);
    float along = dot(coord - src, normalize(dir));
    float b = clamp(1.0 - along / (uResolution.x * uLength), 0.0, 1.0);
    c.rgb *= vec3(0.1 + b * 0.8, 0.3 + b * 0.6, 0.5 + b * 0.5);
    c.rgb = mix(vec3(dot(c.rgb, vec3(0.299, 0.587, 0.114))), c.rgb, uSaturation);
    c.rgb *= uColor;
    outColor = c;
}`;

const WGSL = `${uniformFns}
fn rnd(st: vec2f) -> f32 { return fract(sin(dot(st, vec2f(12.9898, 78.233))) * 43758.5453123); }
fn rayStrength(src: vec2f, refDir: vec2f, coord: vec2f, seedA: f32, seedB: f32, speed: f32) -> f32 {
    let d = coord - src;
    let cosA = dot(normalize(d), refDir);
    let ang = cosA + uDistortion() * sin(uTime() * 2.0 + length(d) * 0.01) * 0.2;
    let spread = pow(max(ang, 0.0), 1.0 / max(uSpread(), 0.001));
    let dist = length(d);
    let res = uResolution();
    let unit = max(res.x, res.y);
    let maxD = unit * uLength();
    let lenFall = clamp((maxD - dist) / maxD, 0.0, 1.0);
    let fadeMax = unit * uFade();
    let fadeFall = clamp((fadeMax - dist) / fadeMax, 0.5, 1.0);
    var pulse = 1.0;
    if (uPulsating() > 0.5) { pulse = 0.8 + 0.2 * sin(uTime() * speed * 3.0); }
    let base = clamp((0.45 + 0.15 * sin(ang * seedA + uTime() * speed)) + (0.3 + 0.2 * cos(-ang * seedB + uTime() * speed)), 0.0, 1.0);
    return base * lenFall * fadeFall * spread * pulse;
}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    let coord = vec2f(uv.x, 1.0 - uv.y) * res;
    let src = uAnchor() * res;
    var dir = uDir();
    if (uMouseInfluence() > 0.0) {
        let m = vec2f(uPointer().x, 1.0 - uPointer().y) * res;
        dir = normalize(mix(uDir(), normalize(m - src), uMouseInfluence()));
    }
    let r1 = rayStrength(src, dir, coord, 36.2214, 21.11349, 1.5 * uSpeed());
    let r2 = rayStrength(src, dir, coord, 22.3991, 18.0234, 1.1 * uSpeed());
    let a = r1 * 0.5 + r2 * 0.4;
    var rgb = vec3f(a);
    if (uNoise() > 0.0) { rgb *= 1.0 - uNoise() + uNoise() * rnd(coord * 0.01 + vec2f(uTime() * 0.1)); }
    let along = dot(coord - src, normalize(dir));
    let b = clamp(1.0 - along / (res.x * uLength()), 0.0, 1.0);
    rgb *= vec3f(0.1 + b * 0.8, 0.3 + b * 0.6, 0.5 + b * 0.5);
    rgb = mix(vec3f(dot(rgb, vec3f(0.299, 0.587, 0.114))), rgb, uSaturation());
    rgb *= uColor();
    return vec4f(rgb, a);
}
`;

export const LIGHT_RAYS_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
