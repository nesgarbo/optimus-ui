import { afterNextRender, DestroyRef, inject, NgZone } from '@angular/core';
import { makeRotation, Rotation } from './globe-math';

/** Mutable view state of a globe: the point facing the viewer, in degrees. */
export class GlobeView {
    lng = 0;
    lat = 15;
    dragging = false;

    rotation(): Rotation {
        return makeRotation(this.lng, this.lat);
    }
}

/**
 * Drag-to-rotate for a globe element (the canvas, or the host that holds several canvases). Call from an injection context. Pointer capture,
 * listeners run outside the Angular zone and are removed with the host.
 * Latitude is clamped to +-80 degrees. `redraw` runs on every move so it also works while the loop is paused.
 */
export function useGlobeDrag(canvas: () => HTMLElement | undefined, view: GlobeView, enabled: () => boolean, redraw: () => void): void {
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
        const el = canvas();
        if (!el) return;
        zone.runOutsideAngular(() => {
            let x = 0;
            let y = 0;
            const down = (e: PointerEvent) => {
                if (!enabled()) return;
                view.dragging = true;
                x = e.clientX;
                y = e.clientY;
                el.setPointerCapture(e.pointerId);
                el.style.cursor = 'grabbing';
            };
            const move = (e: PointerEvent) => {
                if (!view.dragging) return;
                view.lng -= (e.clientX - x) * 0.4;
                view.lat = Math.max(-80, Math.min(80, view.lat + (e.clientY - y) * 0.4));
                x = e.clientX;
                y = e.clientY;
                redraw();
            };
            const up = () => {
                view.dragging = false;
                el.style.cursor = enabled() ? 'grab' : '';
            };
            el.style.cursor = enabled() ? 'grab' : '';
            el.addEventListener('pointerdown', down);
            el.addEventListener('pointermove', move);
            el.addEventListener('pointerup', up);
            el.addEventListener('pointercancel', up);
            destroyRef.onDestroy(() => {
                el.removeEventListener('pointerdown', down);
                el.removeEventListener('pointermove', move);
                el.removeEventListener('pointerup', up);
                el.removeEventListener('pointercancel', up);
            });
        });
    });
}
