/** RGB triple, each channel in 0..1. */
export type Rgb = [number, number, number];

/**
 * Parse `#rgb`, `#rrggbb` or `rgb()/rgba()` into a 0..1 triple. Falls back to white.
 */
export function parseColor(value: string | null | undefined): Rgb {
    if (!value) return [1, 1, 1];
    const v = value.trim();
    if (v.startsWith('#')) {
        const h = v.length === 4 ? v.slice(1).replace(/./g, (c) => c + c) : v.slice(1, 7);
        const n = parseInt(h, 16);
        if (Number.isNaN(n)) return [1, 1, 1];
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(v);
    if (m) return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
    return [1, 1, 1];
}

/**
 * Resolve any CSS color (name, hex, `rgb()`, `hsl()`, `oklch()`, `color-mix()`, `var(--x)`) into a
 * 0..1 triple, as the browser sees it from `host`. Returns `fallback` when the value is empty or
 * invalid, or when there is no DOM (server rendering).
 *
 * A hidden probe inside `host` lets the cascade resolve `var()`; a 1px canvas converts whatever
 * color space comes back into sRGB.
 */
export function resolveCssColor(host: HTMLElement, value: string | null | undefined, fallback: Rgb = [1, 1, 1]): Rgb {
    const v = value?.trim();
    if (!v || typeof document === 'undefined') return fallback;
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;color:transparent';
    probe.style.color = v;
    // A rejected value leaves the transparent default behind.
    host.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!ctx || !computed || computed === 'rgba(0, 0, 0, 0)') return fallback;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = computed;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
}
