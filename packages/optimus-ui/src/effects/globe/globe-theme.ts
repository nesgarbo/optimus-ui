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
