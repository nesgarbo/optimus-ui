import { afterEach, describe, expect, it, vi } from 'vitest';
import { cancelFrame, requestFrame } from './frame';

// What this protects: the engine and its Angular layer run where there are no animation frames (the server that renders the page, a plain Node
// test): asking for a frame returns 0 and runs nothing, cancelling one is a no-op, and neither throws.

describe('animation frames without a browser', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('does not throw and runs nothing when requestAnimationFrame and cancelAnimationFrame are not defined', () => {
        vi.stubGlobal('requestAnimationFrame', undefined);
        vi.stubGlobal('cancelAnimationFrame', undefined);
        const callback = vi.fn();
        expect(requestFrame(callback)).toBe(0);
        expect(() => cancelFrame(0)).not.toThrow();
        expect(() => cancelFrame(7)).not.toThrow();
        expect(callback).not.toHaveBeenCalled();
    });

    it('uses the frames of the runtime when it has them, read at call time', () => {
        const request = vi.fn((callback: FrameRequestCallback) => {
            callback(0);
            return 42;
        });
        const cancel = vi.fn();
        vi.stubGlobal('requestAnimationFrame', request);
        vi.stubGlobal('cancelAnimationFrame', cancel);
        const callback = vi.fn();
        expect(requestFrame(callback)).toBe(42);
        expect(callback).toHaveBeenCalledTimes(1);
        cancelFrame(42);
        expect(cancel).toHaveBeenCalledWith(42);
        cancelFrame(0);
        cancelFrame(undefined);
        expect(cancel).toHaveBeenCalledTimes(1);
    });
});
