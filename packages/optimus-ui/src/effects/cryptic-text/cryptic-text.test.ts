import { describe, expect, it } from 'vitest';
import { scrambleFrame } from './cryptic-text-logic';

describe('scrambleFrame', () => {
    it('keeps revealed characters and spaces', () => {
        expect(scrambleFrame('ab cd', 2, 'X', () => 0)).toBe('ab XX');
    });
    it('reveals everything at full progress', () => {
        expect(scrambleFrame('hello', 5, 'X')).toBe('hello');
    });
    it('scrambles all non space characters at zero progress', () => {
        expect(scrambleFrame('hi yo', 0, 'XY', () => 0.99)).toBe('YY YY');
    });
});
