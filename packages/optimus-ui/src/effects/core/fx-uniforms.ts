export type FxUniformType = 'f32' | 'vec2f' | 'vec3f' | 'vec4f';

/**
 * Declare user uniforms once for both backends. Returns the ordered `names` for `FxShader.uniforms`
 * and WGSL accessor functions (`fn uColor() -> vec3f`) so the WGSL body can call `uColor()`
 * instead of indexing `u.user[i]`. The GLSL side still declares `uniform <type> <name>;` itself.
 */
export function fxUniforms(spec: Record<string, FxUniformType>): { names: string[]; wgsl: string } {
    const swz = { f32: '.x', vec2f: '.xy', vec3f: '.xyz', vec4f: '' };
    const names = Object.keys(spec);
    const wgsl = names.map((n, i) => `fn ${n}() -> ${spec[n]} { return u.user[${i}]${swz[spec[n]]}; }`).join('\n');
    return { names, wgsl };
}

/** WGSL counterpart of `GLSL_NOISE`: `hash21`, `vnoise`, `fbm` (5 octaves). */
export const WGSL_NOISE = `
fn hash21(p0: vec2f) -> f32 { var p = fract(p0 * vec2f(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
fn vnoise(p: vec2f) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2f(1.0, 0.0)), u.x), mix(hash21(i + vec2f(0.0, 1.0)), hash21(i + vec2f(1.0, 1.0)), u.x), u.y);
}
fn fbm(p0: vec2f) -> f32 {
    var p = p0;
    var a = 0.5;
    var s = 0.0;
    for (var i = 0; i < 5; i++) {
        s += a * vnoise(p);
        p = p * 2.02 + vec2f(17.1);
        a *= 0.5;
    }
    return s;
}
`;
