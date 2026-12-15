import { FxShader, fxUniforms, GLSL_NOISE, WGSL_NOISE } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({ uColorA: 'vec3f', uColorB: 'vec3f', uColorC: 'vec3f', uIntensity: 'f32' });

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform float uIntensity;
${GLSL_NOISE}
void main(){
    vec2 p = uv * vec2(uResolution.x / uResolution.y, 1.0) * 1.6;
    float t = uTime * 0.12;
    float n1 = fbm(p * 1.1 + vec2(t, -t * 0.6));
    float n2 = fbm(p * 1.7 - vec2(t * 0.8, t) + n1 * 1.5);
    float band = smoothstep(0.25, 0.85, n2 + (1.0 - uv.y) * 0.35);
    vec3 col = mix(uColorA, uColorB, smoothstep(0.2, 0.7, n1));
    col = mix(col, uColorC, smoothstep(0.45, 0.95, n2) * 0.8);
    float a = band * uIntensity * smoothstep(0.0, 0.5, uv.y + 0.25);
    outColor = vec4(col * a, a);
}`;

const WGSL = `${uniformFns}
${WGSL_NOISE}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    let p = uv * vec2f(res.x / res.y, 1.0) * 1.6;
    let t = uTime() * 0.12;
    let n1 = fbm(p * 1.1 + vec2f(t, -t * 0.6));
    let n2 = fbm(p * 1.7 - vec2f(t * 0.8, t) + vec2f(n1 * 1.5));
    let band = smoothstep(0.25, 0.85, n2 + (1.0 - uv.y) * 0.35);
    var col = mix(uColorA(), uColorB(), smoothstep(0.2, 0.7, n1));
    col = mix(col, uColorC(), smoothstep(0.45, 0.95, n2) * 0.8);
    let a = band * uIntensity() * smoothstep(0.0, 0.5, uv.y + 0.25);
    return vec4f(col * a, a);
}
`;

export const AURORA_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
