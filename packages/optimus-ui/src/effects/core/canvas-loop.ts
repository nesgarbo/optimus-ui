import { afterNextRender, DestroyRef, inject, NgZone } from '@angular/core';

export interface CanvasFrame {
    ctx: CanvasRenderingContext2D;
    /** Canvas width in CSS pixels. */
    width: number;
    /** Canvas height in CSS pixels. */
    height: number;
    /** Seconds since the previous frame (0 for a static frame). */
    dt: number;
    /** Seconds since the loop started, only advancing while running. */
    time: number;
}

export interface CanvasLoopOptions {
    canvas: () => HTMLCanvasElement | undefined;
    /** Upper bound for the device pixel ratio. Default 2. */
    maxPixelRatio?: number;
    /** Called after every size change, before the next draw. Use it to (re)allocate state. */
    resize?: (width: number, height: number) => void;
    /** Draw one frame. The context is already scaled so you draw in CSS pixels. */
    draw: (frame: CanvasFrame) => void;
    /** Extra pointer tracking element-relative in CSS pixels, null when it leaves. */
    pointer?: (x: number | null, y: number | null) => void;
}

export interface CanvasLoop {
    /** Draw a single frame now (static frame, dt = 0). */
    redraw(): void;
}

/**
 * Canvas2D render loop bound to the host component lifetime. Call from an injection context.
 * Browser only (starts after first render), runs outside the Angular zone, caps the pixel ratio,
 * pauses while off screen or when the tab is hidden, and draws a single frame when the
 * user prefers reduced motion.
 */
export function useCanvasLoop(options: CanvasLoopOptions): CanvasLoop {
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    let redraw = () => {};
    afterNextRender(() => {
        const canvas = options.canvas();
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        zone.runOutsideAngular(() => {
            const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
            let width = 0;
            let height = 0;
            let raf = 0;
            let last = 0;
            let time = 0;
            let inView = true;
            let running = false;
            let disposed = false;

            const size = () => {
                const dpr = Math.min(options.maxPixelRatio ?? 2, window.devicePixelRatio || 1);
                width = canvas.clientWidth;
                height = canvas.clientHeight;
                canvas.width = Math.max(1, Math.round(width * dpr));
                canvas.height = Math.max(1, Math.round(height * dpr));
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                options.resize?.(width, height);
            };
            const frame = (dt: number) => options.draw({ ctx, width, height, dt, time });
            const tick = (now: number) => {
                if (!running) return;
                const dt = Math.min(0.1, (now - last) / 1000);
                last = now;
                time += dt;
                frame(dt);
                raf = requestAnimationFrame(tick);
            };
            const update = () => {
                const should = !reduced && inView && !document.hidden && !disposed;
                if (should && !running) {
                    running = true;
                    last = performance.now();
                    raf = requestAnimationFrame(tick);
                } else if (!should && running) {
                    running = false;
                    cancelAnimationFrame(raf);
                }
            };

            size();
            frame(0);
            redraw = () => frame(0);

            const ro = new ResizeObserver(() => {
                size();
                if (!running) frame(0);
            });
            ro.observe(canvas);
            const io = new IntersectionObserver(([e]) => {
                inView = e.isIntersecting;
                update();
            });
            io.observe(canvas);
            document.addEventListener('visibilitychange', update);

            const host = canvas.parentElement ?? canvas;
            const move = (e: PointerEvent) => {
                const r = canvas.getBoundingClientRect();
                options.pointer?.(e.clientX - r.left, e.clientY - r.top);
            };
            const leave = () => options.pointer?.(null, null);
            if (options.pointer) {
                host.addEventListener('pointermove', move, { passive: true });
                host.addEventListener('pointerleave', leave);
            }
            update();

            destroyRef.onDestroy(() => {
                disposed = true;
                running = false;
                cancelAnimationFrame(raf);
                ro.disconnect();
                io.disconnect();
                document.removeEventListener('visibilitychange', update);
                host.removeEventListener('pointermove', move);
                host.removeEventListener('pointerleave', leave);
            });
        });
    });
    return { redraw: () => redraw() };
}
