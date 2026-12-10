/**
 * Animation frames that survive a runtime without them: the server that renders the page has no `requestAnimationFrame`, and a destroyed grid
 * still cancels the frame it asked for. The functions are read at call time, so a test can replace them.
 */
type FrameGlobals = { requestAnimationFrame?: (callback: FrameRequestCallback) => number; cancelAnimationFrame?: (id: number) => void };

/** Asks for the next frame. Without animation frames (the server) it returns 0 and runs nothing: a frame is a paint, and a server never paints. */
export function requestFrame(callback: () => void): number {
    const raf = (globalThis as FrameGlobals).requestAnimationFrame;
    return typeof raf === 'function' ? raf.call(globalThis, callback) : 0;
}

/** Cancels a frame `requestFrame` returned; a no-op where there are no frames. */
export function cancelFrame(id: number | null | undefined): void {
    if (!id) return;
    const cancel = (globalThis as FrameGlobals).cancelAnimationFrame;
    if (typeof cancel === 'function') cancel.call(globalThis, id);
}
