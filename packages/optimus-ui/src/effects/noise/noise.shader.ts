import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({ uColor: 'vec3f', uAlpha: 'f32', uSize: 'f32', uScale: 'vec2f', uSeed: 'f32' });

/**
 * Film grain: every pixel of a repeating `uSize` tile gets a random level from an integer hash of
 * (tile pixel, step). `uSeed` is the step: it changes every `patternRefreshInterval` frames.
 */

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec3 uColor;
uniform float uAlpha;
uniform float uSize;
uniform vec2 uScale;
uniform float uSeed;
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint x, uint y, uint z){ return float(pcg(x + pcg(y + pcg(z)))) / 4294967295.0; }
void main(){
    vec2 p = floor(uv * uResolution / max(uScale, vec2(0.001)));
    float size = max(uSize, 1.0);
    vec2 q = p - floor(p / size) * size;
    float v = rnd(uint(q.x), uint(q.y), uint(uSeed));
    outColor = vec4(uColor * v * uAlpha, uAlpha);
}`;

const WGSL = `${uniformFns}
fn pcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn rnd(x: u32, y: u32, z: u32) -> f32 { return f32(pcg(x + pcg(y + pcg(z)))) / 4294967295.0; }
fn effect(uv: vec2f) -> vec4f {
    let p = floor(uv * uResolution() / max(uScale(), vec2f(0.001)));
    let size = max(uSize(), 1.0);
    let q = p - floor(p / size) * size;
    let v = rnd(u32(q.x), u32(q.y), u32(uSeed()));
    return vec4f(uColor() * v * uAlpha(), uAlpha());
}
`;

export const NOISE_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
