import { afterNextRender, DestroyRef, ElementRef, inject, NgZone, signal, Signal } from '@angular/core';

/**
 * Signal that is true while the host element is on screen and the tab is visible.
 * Starts true so server render and first paint match. Browser only, runs outside the zone.
 * Use it to pause CSS animations (`animation-play-state`) or SVG SMIL (`pauseAnimations`).
 */
export function useInView(target?: () => Element | undefined): Signal<boolean> {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    const visible = signal(true);
    afterNextRender(() => {
        let onScreen = true;
        const sync = () => {
            const v = onScreen && !document.hidden;
            if (v !== visible()) zone.run(() => visible.set(v));
        };
        zone.runOutsideAngular(() => {
            const io = new IntersectionObserver(([e]) => {
                onScreen = e.isIntersecting;
                sync();
            });
            io.observe(target?.() ?? host.nativeElement);
            document.addEventListener('visibilitychange', sync);
            destroyRef.onDestroy(() => {
                io.disconnect();
                document.removeEventListener('visibilitychange', sync);
            });
        });
    });
    return visible.asReadonly();
}

/** True when the user asks for reduced motion. Safe on the server (returns false). */
export function prefersReducedMotion(): boolean {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
