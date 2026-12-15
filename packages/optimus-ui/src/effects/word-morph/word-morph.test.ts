import { describe, expect, it } from 'vitest';
import { morphKeyframes } from './word-morph-logic';

describe('morphKeyframes', () => {
    it('fades the incoming word in and the outgoing word out', () => {
        const inc = morphKeyframes(true, 10);
        const out = morphKeyframes(false, 10);
        expect(inc[0].opacity).toBeLessThan(0.1);
        expect(inc[10].opacity).toBe(1);
        expect(out[0].opacity).toBe(1);
        expect(out[10].opacity).toBeLessThan(0.1);
        expect(inc[10].filter).toBe('blur(0px)');
    });
});
