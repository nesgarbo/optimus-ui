import { afterNextRender, DestroyRef, ElementRef, inject, NgZone, signal, Signal } from '@angular/core';

/**
 * Track whether the host element is on screen and the tab is visible.
 * Call from an injection context. The signal stays false on the server. `onChange` runs outside the Angular zone.
 */
export function useVisibility(target?: () => Element | undefined, onChange?: (visible: boolean) => void): Signal<boolean> {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    const visible = signal(false);
    afterNextRender(() => {
        const el = target?.() ?? host;
        let inView = false;
        const update = () => {
            const next = inView && !document.hidden;
            if (next === visible()) return;
            visible.set(next);
            onChange?.(next);
        };
        const io = zone.runOutsideAngular(() => new IntersectionObserver(([e]) => ((inView = e.isIntersecting), update())));
        io.observe(el);
        document.addEventListener('visibilitychange', update);
        destroyRef.onDestroy(() => {
            io.disconnect();
            document.removeEventListener('visibilitychange', update);
        });
    });
    return visible.asReadonly();
}

/** Create a `requestAnimationFrame` loop that can be started and stopped. Ticks receive the elapsed ms since the last frame. */
export function createLoop(tick: (dt: number, now: number) => void): { start(): void; stop(): void } {
    let id = 0;
    let last = 0;
    const frame = (now: number) => {
        tick(last ? Math.min(now - last, 100) : 16, now);
        last = now;
        id = requestAnimationFrame(frame);
    };
    return {
        start() {
            if (!id) id = requestAnimationFrame(frame);
        },
        stop() {
            cancelAnimationFrame(id);
            id = 0;
            last = 0;
        }
    };
}
