import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({
    uDpr: 'f32',
    uCell: 'f32',
    uChance: 'f32',
    uTwinkle: 'vec4f',
    uStar: 'vec3f',
    uShotOn: 'f32',
    uShot: 'vec4f',
    uShotHead: 'vec3f',
    uShotTrail: 'vec3f'
});

/*
 * Procedural star field, no star buffer. The sky is cut into square cells of `uCell` CSS px; each cell
 * holds a star with probability `uChance` (so the average stays `density` stars per px squared). The star
 * sits at least 1.1 px from the cell edge, so a pixel only has to look at its own cell.
 *   uTwinkle = (all twinkle 0|1, twinkle probability, min period, max period).
 *   uShot    = (head x, head y, tail x, tail y) in CSS px, y down, drawn when uShotOn is 1.
 * Opacity, radius and the shooting star gradient follow the Canvas2D renderer, so the look is the same.
 */

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform float uDpr;
uniform float uCell;
uniform float uChance;
uniform vec4 uTwinkle;
uniform vec3 uStar;
uniform float uShotOn;
uniform vec4 uShot;
uniform vec3 uShotHead;
uniform vec3 uShotTrail;
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h(vec2 id, float k){ return hash21(id + vec2(k * 17.13, k * 5.71)); }
void main(){
    float dpr = max(uDpr, 0.5);
    vec2 p = vec2(uv.x, 1.0 - uv.y) * uResolution / dpr;
    vec4 col = vec4(0.0);
    vec2 id = floor(p / uCell);
    vec2 loc = p - id * uCell;
    if (h(id, 0.0) < uChance){
        vec2 sp = vec2(1.1) + (uCell - 2.2) * vec2(h(id, 1.0), h(id, 2.0));
        float r = 0.5 + 0.05 * h(id, 3.0);
        float cov = clamp((r - length(loc - sp)) * dpr + 0.5, 0.0, 1.0);
        if (cov > 0.0){
            float a = 0.5 + 0.5 * h(id, 4.0);
            if (uTwinkle.x > 0.5 || h(id, 5.0) < uTwinkle.y){
                float period = uTwinkle.z + h(id, 6.0) * (uTwinkle.w - uTwinkle.z);
                if (period > 0.0) a = 0.5 + abs(sin(uTime / period) * 0.5);
            }
            float al = a * cov;
            col = vec4(uStar * al, al);
        }
    }
    if (uShotOn > 0.5){
        vec2 tail = uShot.zw;
        vec2 ab = uShot.xy - tail;
        float t = clamp(dot(p - tail, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
        float cov = clamp((0.75 - length(p - (tail + ab * t))) * dpr + 0.5, 0.0, 1.0);
        if (cov > 0.0){
            float al = 1.0;
            vec3 c = mix(uShotTrail, uShotHead, (t - 0.7) / 0.3);
            if (t < 0.7){
                al = t / 0.7;
                c = uShotTrail * al;
            }
            vec4 shot = vec4(c * al * cov, al * cov);
            col = shot + col * (1.0 - shot.a);
        }
    }
    outColor = col;
}`;

const WGSL = `${uniformFns}
fn hash21(p0: vec2f) -> f32 { var p = fract(p0 * vec2f(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
fn h(id: vec2f, k: f32) -> f32 { return hash21(id + vec2f(k * 17.13, k * 5.71)); }
fn effect(uv: vec2f) -> vec4f {
    let dpr = max(uDpr(), 0.5);
    let p = vec2f(uv.x, 1.0 - uv.y) * uResolution() / dpr;
    var col = vec4f(0.0);
    let cell = uCell();
    let id = floor(p / cell);
    let loc = p - id * cell;
    if (h(id, 0.0) < uChance()) {
        let sp = vec2f(1.1) + (cell - 2.2) * vec2f(h(id, 1.0), h(id, 2.0));
        let r = 0.5 + 0.05 * h(id, 3.0);
        let cov = clamp((r - length(loc - sp)) * dpr + 0.5, 0.0, 1.0);
        if (cov > 0.0) {
            let tw = uTwinkle();
            var a = 0.5 + 0.5 * h(id, 4.0);
            if (tw.x > 0.5 || h(id, 5.0) < tw.y) {
                let period = tw.z + h(id, 6.0) * (tw.w - tw.z);
                if (period > 0.0) { a = 0.5 + abs(sin(uTime() / period) * 0.5); }
            }
            let al = a * cov;
            col = vec4f(uStar() * al, al);
        }
    }
    if (uShotOn() > 0.5) {
        let s = uShot();
        let tail = s.zw;
        let ab = s.xy - tail;
        let t = clamp(dot(p - tail, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
        let cov = clamp((0.75 - length(p - (tail + ab * t))) * dpr + 0.5, 0.0, 1.0);
        if (cov > 0.0) {
            var al = 1.0;
            var c = mix(uShotTrail(), uShotHead(), (t - 0.7) / 0.3);
            if (t < 0.7) {
                al = t / 0.7;
                c = uShotTrail() * al;
            }
            let shot = vec4f(c * al * cov, al * cov);
            col = shot + col * (1.0 - shot.a);
        }
    }
    return col;
}
`;

export const STARRYSKY_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
