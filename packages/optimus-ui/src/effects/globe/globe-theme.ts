import { afterNextRender, DestroyRef, inject, signal, Signal } from '@angular/core';
import { resolveCssColor, Rgb } from '@openng/optimus-ui/effects/core';

/**
 * Signal bumped when the page theme changes (class, style or data attribute of the root element),
 * so colors read from design tokens can be read again. Call from an injection context.
 */
export function useThemeVersion(): Signal<number> {
    const version = signal(0);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
        const observer = new MutationObserver(() => version.update((v) => v + 1));
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
        destroyRef.onDestroy(() => observer.disconnect());
    });
    return version;
}

/** The explicit value, or else the computed value of the custom property `token` on `host`. */
function source(host: HTMLElement, explicit: string | undefined, token: string): string {
    return (explicit || getComputedStyle(host).getPropertyValue(token)).trim();
}

/** Resolves a color to a 0..1 triple. An explicit input value wins over the design token. */
export function themeRgb(host: HTMLElement, explicit: string | undefined, token: string, fallback: Rgb): Rgb {
    return resolveCssColor(host, source(host, explicit, token), fallback);
}

/**
 * Resolves a color to a string a canvas accepts as `fillStyle`, keeping its alpha.
 * Returns `fallback` for an empty, invalid or fully transparent value.
 */
export function themeColor(host: HTMLElement, explicit: string | undefined, token: string, fallback: string): string {
    const v = source(host, explicit, token);
    if (!v || typeof document === 'undefined') return fallback;
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;color:transparent';
    probe.style.color = v;
    host.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return !computed || computed === 'rgba(0, 0, 0, 0)' ? fallback : computed;
}

/** RGB triple plus alpha, each channel in 0..1. */
export type Rgba = [number, number, number, number];

/** Alpha of a CSS color string as the browser reports it (`rgba()`, `rgb(... / a)`, `oklch(... / a)`). 1 when there is none. */
export function cssAlpha(value: string): number {
    const v = value.trim();
    const m = /\/\s*([\d.]+)(%?)\s*\)$/.exec(v) ?? /^rgba\(\s*[^,]+,[^,]+,[^,]+,\s*([\d.]+)(%?)\s*\)$/i.exec(v);
    if (!m) return 1;
    const a = Number(m[1]) / (m[2] ? 100 : 1);
    return Number.isFinite(a) ? Math.min(1, Math.max(0, a)) : 1;
}

/** Like `themeRgb`, but keeps the alpha of the color (a GPU shader has no `fillStyle` string to lean on). */
export function themeRgba(host: HTMLElement, explicit: string | undefined, token: string, fallback: Rgba): Rgba {
    const v = source(host, explicit, token);
    if (!v) return fallback;
    const rgb = resolveCssColor(host, v, [fallback[0], fallback[1], fallback[2]]);
    const css = themeColor(host, explicit, token, '');
    return [rgb[0], rgb[1], rgb[2], css ? cssAlpha(css) : fallback[3]];
}
