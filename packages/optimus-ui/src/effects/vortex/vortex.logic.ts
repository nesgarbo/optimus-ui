/** Samples along each wave on the GPU. The ribbon has `VORTEX_POINTS + 1` points. */
export const VORTEX_POINTS = 192;

/** Width and height of the SVG viewBox the waves were designed in. */
export const VORTEX_VIEW = { width: 2000, height: 1200 } as const;

/** Most waves the GPU path builds, so the storage buffer stays bounded. */
export const VORTEX_MAX_WAVES = 8192;

/** CSS animation state of one wave: rotateX angle in radians, translateY in viewBox units, uniform scale. */
export interface WaveKey {
    angle: number;
    ty: number;
    scale: number;
}

/**
 * Phase 0..1 of wave `index` (zero based) at `time` seconds. Mirrors the CSS: every wave runs the same
 * `duration` loop with a negative delay of `duration / count * index * 0.5`.
 */
export function wavePhase(time: number, index: number, count: number, duration: number): number {
    const p = time / Math.max(duration, 0.001) + (index * 0.5) / Math.max(1, count);
    return p - Math.floor(p);
}

/**
 * The `p-vortex-spin` keyframes at `phase`: `rotateX(0..360deg) translateY(0 -2% 0 2% 0) scale(1 .97 1 1.03 1)`,
 * linear between the keyframes. translateY is a percentage of the viewBox height.
 */
export function waveKey(phase: number): WaveKey {
    const f = phase * 2 - Math.floor(phase * 2);
    const tri = 1 - Math.abs(2 * f - 1);
    const sign = phase >= 0.5 ? 1 : -1;
    return { angle: phase * Math.PI * 2, ty: sign * 0.02 * VORTEX_VIEW.height * tri, scale: 1 + sign * 0.03 * tri };
}

/** Point `t` of the wave path `M0 600 C c c/2, 2000-c 1200-c/2, 2000 600`, with `c = 100 + 20 * (index + 1)`. */
export function waveControl(index: number): number {
    return 100 + (index + 1) * 20;
}

/** Cubic Bezier of a wave at `t` (0..1) in viewBox units. */
export function wavePoint(c: number, t: number): [number, number] {
    const s = 1 - t;
    const b = [c, c / 2];
    const d = [2000 - c, 1200 - c / 2];
    const k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    return [k[1] * b[0] + k[2] * d[0] + k[3] * 2000, k[0] * 600 + k[1] * b[1] + k[2] * d[1] + k[3] * 600];
}

/** Scale of the viewBox `xMidYMid slice` inside a box of `w` by `h` px. */
export function sliceScale(w: number, h: number): number {
    return Math.max(w / VORTEX_VIEW.width, h / VORTEX_VIEW.height);
}

/**
 * Where a viewBox point lands in a `w` by `h` box after the wave transform (origin at the viewBox center,
 * `transform-origin: 50% 50%`). rotateX without perspective only squashes y by cos(angle).
 */
export function projectPoint(p: readonly [number, number], key: WaveKey, w: number, h: number): [number, number] {
    const s = sliceScale(w, h);
    const x = (p[0] - 1000) * key.scale;
    const y = ((p[1] - 600) * key.scale + key.ty) * Math.cos(key.angle);
    return [w / 2 + x * s, h / 2 + y * s];
}

/** Seconds from a CSS time (`8s`, `500ms`, a comma list takes the first). Returns `fallback` when it is not a positive time. */
export function parseSeconds(value: string | null | undefined, fallback: number): number {
    const m = /^\s*([\d.]+)\s*(ms|s)\b/i.exec(value ?? '');
    if (!m) return fallback;
    const n = Number(m[1]) * (m[2].toLowerCase() === 'ms' ? 0.001 : 1);
    return n > 0 && Number.isFinite(n) ? n : fallback;
}

/**
 * Resolve any CSS time (`8s`, `var(--x)`, `calc(...)`) to seconds as the browser sees it from `host`.
 * A hidden probe lets the cascade resolve `var()`, and the computed `transition-duration` is always in seconds.
 */
export function resolveCssSeconds(host: HTMLElement, value: string | null | undefined, fallback: number): number {
    const v = value?.trim();
    if (!v || typeof document === 'undefined') return fallback;
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
    probe.style.transitionDuration = v;
    host.appendChild(probe);
    const computed = getComputedStyle(probe).transitionDuration;
    probe.remove();
    return parseSeconds(computed, fallback);
}

/** Resolve any CSS length (`8px`, `0.5em`, `var(--x)`) to px as the browser sees it from `host`. Returns `fallback` when empty or invalid. */
export function resolveCssLength(host: HTMLElement, value: string | null | undefined, fallback: number): number {
    const v = value?.trim();
    if (!v || typeof document === 'undefined') return fallback;
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;height:0;overflow:hidden';
    probe.style.width = v;
    host.appendChild(probe);
    const px = parseFloat(getComputedStyle(probe).width);
    probe.remove();
    return Number.isFinite(px) ? px : fallback;
}
