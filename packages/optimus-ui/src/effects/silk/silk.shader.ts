import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({ uColor: 'vec3f', uSpeed: 'f32', uScale: 'f32', uRotation: 'f32', uNoise: 'f32' });

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec3 uColor;
uniform float uSpeed;
uniform float uScale;
uniform float uRotation;
uniform float uNoise;
float grain(vec2 p){ return fract(2.71828 * sin(2.71828 * p.x) * sin(2.71828 * p.y) * (1.0 + p.x)); }
void main(){
    float c = cos(uRotation), s = sin(uRotation);
    vec2 p = mat2(c, -s, s, c) * (uv * uScale) * uScale;
    float t = uSpeed * uTime * 6.0;
    p.y += 0.03 * sin(8.0 * p.x - t);
    float pattern = 0.6 + 0.4 * sin(5.0 * (p.x + p.y + cos(3.0 * p.x + 5.0 * p.y) + 0.02 * t) + sin(20.0 * (p.x + p.y - 0.1 * t)));
    vec3 col = uColor * pattern - grain(gl_FragCoord.xy) / 15.0 * uNoise;
    outColor = vec4(max(col, 0.0), 1.0);
}`;

const WGSL = `${uniformFns}
fn grain(p: vec2f) -> f32 { return fract(2.71828 * sin(2.71828 * p.x) * sin(2.71828 * p.y) * (1.0 + p.x)); }
fn effect(uv: vec2f) -> vec4f {
    let c = cos(uRotation());
    let s = sin(uRotation());
    var p = mat2x2f(c, -s, s, c) * (uv * uScale()) * uScale();
    let t = uSpeed() * uTime() * 6.0;
    p.y += 0.03 * sin(8.0 * p.x - t);
    let pattern = 0.6 + 0.4 * sin(5.0 * (p.x + p.y + cos(3.0 * p.x + 5.0 * p.y) + 0.02 * t) + sin(20.0 * (p.x + p.y - 0.1 * t)));
    let col = uColor() * pattern - grain(uv * uResolution()) / 15.0 * uNoise();
    return vec4f(max(col, vec3f(0.0)), 1.0);
}
`;

export const SILK_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
