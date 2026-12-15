import { describe, expect, it } from 'vitest';
import { raysAnchor } from './anchor';

describe('raysAnchor', () => {
    it('defaults to top-center pointing down', () => {
        expect(raysAnchor('top-center')).toEqual({ anchor: [0.5, -0.2], dir: [0, 1] });
    });
    it('places side origins outside the box pointing inward', () => {
        expect(raysAnchor('left')).toEqual({ anchor: [-0.2, 0.5], dir: [1, 0] });
        expect(raysAnchor('right').dir).toEqual([-1, 0]);
    });
    it('bottom origins point up', () => {
        expect(raysAnchor('bottom-right')).toEqual({ anchor: [1, 1.2], dir: [0, -1] });
    });
});
