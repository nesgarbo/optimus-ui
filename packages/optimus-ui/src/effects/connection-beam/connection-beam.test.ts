import { describe, expect, it } from 'vitest';
import { beamGradient, beamPath } from './connection-beam.logic';

describe('beamPath', () => {
    it('draws a straight line without curvature', () => expect(beamPath(0, 0, 100, 10, 0)).toEqual({ path: 'M 0,0 L 100,10', vertical: false }));
    it('detects vertical runs and bends sideways', () => expect(beamPath(0, 0, 10, 100, 20)).toEqual({ path: 'M 0,0 Q -15,50 10,100', vertical: true }));
    it('bends horizontal runs upward', () => expect(beamPath(0, 0, 100, 0, 20).path).toBe('M 0,0 Q 50,-20 100,0'));
});

describe('beamGradient', () => {
    it('reverses direction', () => {
        expect(beamGradient(false, false).x1).toBe('10%;110%');
        expect(beamGradient(false, true).x1).toBe('90%;-10%');
        expect(beamGradient(true, false).y1).toBe('10%;110%');
    });
});
