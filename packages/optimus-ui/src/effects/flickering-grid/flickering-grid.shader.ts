import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({ uColor: 'vec3f', uMax: 'f32', uSquare: 'f32', uCell: 'f32', uDpr: 'f32', uClock: 'f32' });

/**
 * One fragment per pixel, no per-cell state. A pixel finds its cell, then its square coverage.
 * Each cell re-rolls its opacity when `floor(uClock + phase(cell))` ticks. `uClock` advances by
 * `flickerChance` per second, so every cell re-rolls on average `flickerChance` times a second.
 */

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec3 uColor;
uniform float uMax;
uniform float uSquare;
uniform float uCell;
uniform float uDpr;
uniform float uClock;
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint x, uint y, uint z){ return float(pcg(x + pcg(y + pcg(z)))) / 4294967295.0; }
void main(){
    vec2 px = vec2(uv.x, 1.0 - uv.y) * uResolution / uDpr;
    float cell = max(uCell, 1.0);
    vec2 id = floor(px / cell);
    vec2 local = px - id * cell;
    vec2 edge = clamp(local * uDpr + 0.5, 0.0, 1.0) * clamp((uSquare - local) * uDpr + 0.5, 0.0, 1.0);
    float cover = edge.x * edge.y;
    uint cx = uint(id.x);
    uint cy = uint(id.y);
    float phase = rnd(cx, cy, 7u);
    float level = rnd(cx, cy, 11u + uint(floor(uClock + phase))) * uMax;
    float a = level * cover;
    outColor = vec4(uColor * a, a);
}`;

const WGSL = `${uniformFns}
fn pcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn rnd(x: u32, y: u32, z: u32) -> f32 { return f32(pcg(x + pcg(y + pcg(z)))) / 4294967295.0; }
fn effect(uv: vec2f) -> vec4f {
    let px = vec2f(uv.x, 1.0 - uv.y) * uResolution() / uDpr();
    let cell = max(uCell(), 1.0);
    let id = floor(px / cell);
    let local = px - id * cell;
    let edge = clamp(local * uDpr() + 0.5, vec2f(0.0), vec2f(1.0)) * clamp((uSquare() - local) * uDpr() + 0.5, vec2f(0.0), vec2f(1.0));
    let cover = edge.x * edge.y;
    let cx = u32(id.x);
    let cy = u32(id.y);
    let phase = rnd(cx, cy, 7u);
    let level = rnd(cx, cy, 11u + u32(floor(uClock() + phase))) * uMax();
    let a = level * cover;
    return vec4f(uColor() * a, a);
}
`;

export const FLICKERING_GRID_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
