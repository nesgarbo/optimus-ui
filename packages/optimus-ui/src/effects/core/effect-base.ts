import { afterNextRender, DestroyRef, ElementRef, inject, NgZone, signal, Signal } from '@angular/core';
import { ShaderCanvas, ShaderCanvasOptions } from './shader-canvas';

/**
 * Create a `ShaderCanvas` bound to the host component lifetime.
 *
 * Call from an injection context (constructor or field initializer). The canvas
 * is created after the first render, runs outside the Angular zone, and is
 * disposed with the host. Returns a signal: it holds the runtime once it exists
 * (browser only, after first render), so an `effect` can push inputs into it.
 */
export function useShaderCanvas(canvas: () => HTMLCanvasElement | undefined, options: () => ShaderCanvasOptions, setup: (sc: ShaderCanvas) => void): Signal<ShaderCanvas | undefined> {
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    const state = signal<ShaderCanvas | undefined>(undefined);
    afterNextRender(() => {
        const el = canvas();
        if (!el) return;
        zone.runOutsideAngular(() => {
            const instance = new ShaderCanvas(el, options());
            setup(instance);
            instance.play();
            state.set(instance);
        });
    });
    destroyRef.onDestroy(() => state()?.dispose());
    return state.asReadonly();
}

/** Host element getter, handy in effect components. */
export function hostElement(): HTMLElement {
    return inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
