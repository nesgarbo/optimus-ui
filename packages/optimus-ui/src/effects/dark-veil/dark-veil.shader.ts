import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';
import { CPPN_GLSL, CPPN_WGSL } from './cppn';

const { names, wgsl: uniformFns } = fxUniforms({ uHueShift: 'f32', uNoise: 'f32', uScan: 'f32', uScanFreq: 'f32', uWarp: 'f32' });

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform float uHueShift;
uniform float uNoise;
uniform float uScan;
uniform float uScanFreq;
uniform float uWarp;
${CPPN_GLSL}
void main(){
    vec2 p = gl_FragCoord.xy / uResolution * 2.0 - 1.0;
    p.y *= -1.0;
    p += uWarp * vec2(sin(p.y * 6.283 + uTime * 0.5), cos(p.x * 6.283 + uTime * 0.5)) * 0.05;
    vec4 col = cppn_fn(p, 0.1 * sin(0.3 * uTime), 0.1 * sin(0.69 * uTime), 0.1 * sin(0.44 * uTime));
    col.rgb = hueShiftRGB(col.rgb, uHueShift);
    float s = sin(gl_FragCoord.y * uScanFreq) * 0.5 + 0.5;
    col.rgb *= 1.0 - s * s * uScan;
    col.rgb += (rand(gl_FragCoord.xy + uTime) - 0.5) * uNoise;
    outColor = vec4(clamp(col.rgb, 0.0, 1.0), 1.0);
}`;

const WGSL = `${uniformFns}
${CPPN_WGSL}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    let fc = uv * res;
    let t = uTime();
    var p = fc / res * 2.0 - vec2f(1.0);
    p.y = -p.y;
    p += uWarp() * vec2f(sin(p.y * 6.283 + t * 0.5), cos(p.x * 6.283 + t * 0.5)) * 0.05;
    let c = cppn_fn(p, 0.1 * sin(0.3 * t), 0.1 * sin(0.69 * t), 0.1 * sin(0.44 * t));
    var rgb = hueShiftRGB(c.rgb, uHueShift());
    let s = sin(fc.y * uScanFreq()) * 0.5 + 0.5;
    rgb *= 1.0 - s * s * uScan();
    rgb += vec3f((rand(fc + vec2f(t)) - 0.5) * uNoise());
    return vec4f(clamp(rgb, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;

export const DARK_VEIL_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
