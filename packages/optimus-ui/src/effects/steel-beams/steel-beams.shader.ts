import { FxShader, fxUniforms, GLSL_NOISE, WGSL_NOISE } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({ uLight: 'vec3f', uBeamWidth: 'f32', uBeamHeight: 'f32', uBeamCount: 'f32', uNoise: 'f32', uScale: 'f32', uRotation: 'f32' });

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec3 uLight;
uniform float uBeamWidth;
uniform float uBeamHeight;
uniform float uBeamCount;
uniform float uNoise;
uniform float uScale;
uniform float uRotation;
${GLSL_NOISE}
float field(float y, float off, float z){
    vec2 c = vec2((y + off) * uScale * 2.5, z);
    return vnoise(c) + 0.5 * vnoise(c * 2.1 + 7.0);
}
void main(){
    float aspect = uResolution.x / uResolution.y;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 10.7;
    float ca = cos(uRotation), sa = sin(uRotation);
    vec2 q = vec2(p.x * ca + p.y * sa, -p.x * sa + p.y * ca);
    float total = uBeamCount * uBeamWidth;
    float fx = (q.x + total * 0.5) / uBeamWidth;
    float idx = floor(fx);
    float px = fwidth(q.x) / uBeamWidth;
    float inside = smoothstep(0.0, px, fx) * (1.0 - smoothstep(uBeamCount - px, uBeamCount, fx));
    inside *= 1.0 - smoothstep(uBeamHeight * 0.5 - 0.05, uBeamHeight * 0.5, abs(q.y));
    if (inside <= 0.0) { outColor = vec4(0.0); return; }
    float off = hash21(vec2(idx, 3.7)) * 300.0;
    float z = uTime * 0.6 + hash21(vec2(idx, 9.1)) * 40.0;
    float e = 0.03;
    float g = (field(q.y + e, off, z) - field(q.y - e, off, z)) / (2.0 * e);
    vec3 n = normalize(vec3(0.0, -g * 1.6, 1.0));
    vec3 L = normalize(vec3(0.0, 3.0, 10.0));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(n, H), 0.0), 22.0);
    float diff = max(dot(n, L), 0.0);
    vec3 col = uLight * (spec * 0.85 + diff * 0.14) + vec3(0.025);
    col -= hash21(gl_FragCoord.xy) / 15.0 * uNoise;
    col = clamp(col, 0.0, 1.0);
    outColor = vec4(col * inside, inside);
}`;

const WGSL = `${uniformFns}
${WGSL_NOISE}
fn field(y: f32, off: f32, z: f32) -> f32 {
    let c = vec2f((y + off) * uScale() * 2.5, z);
    return vnoise(c) + 0.5 * vnoise(c * 2.1 + vec2f(7.0));
}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    let aspect = res.x / res.y;
    let p = (uv - vec2f(0.5)) * vec2f(aspect, 1.0) * 10.7;
    let ca = cos(uRotation());
    let sa = sin(uRotation());
    let q = vec2f(p.x * ca + p.y * sa, -p.x * sa + p.y * ca);
    let total = uBeamCount() * uBeamWidth();
    let fx = (q.x + total * 0.5) / uBeamWidth();
    let idx = floor(fx);
    let px = fwidth(q.x) / uBeamWidth();
    var inside = smoothstep(0.0, px, fx) * (1.0 - smoothstep(uBeamCount() - px, uBeamCount(), fx));
    inside *= 1.0 - smoothstep(uBeamHeight() * 0.5 - 0.05, uBeamHeight() * 0.5, abs(q.y));
    if (inside <= 0.0) { return vec4f(0.0); }
    let off = hash21(vec2f(idx, 3.7)) * 300.0;
    let z = uTime() * 0.6 + hash21(vec2f(idx, 9.1)) * 40.0;
    let e = 0.03;
    let g = (field(q.y + e, off, z) - field(q.y - e, off, z)) / (2.0 * e);
    let n = normalize(vec3f(0.0, -g * 1.6, 1.0));
    let L = normalize(vec3f(0.0, 3.0, 10.0));
    let H = normalize(L + vec3f(0.0, 0.0, 1.0));
    let spec = pow(max(dot(n, H), 0.0), 22.0);
    let diff = max(dot(n, L), 0.0);
    var col = uLight() * (spec * 0.85 + diff * 0.14) + vec3f(0.025);
    col -= vec3f(hash21(uv * res) / 15.0 * uNoise());
    col = clamp(col, vec3f(0.0), vec3f(1.0));
    return vec4f(col * inside, inside);
}
`;

export const STEEL_BEAMS_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
