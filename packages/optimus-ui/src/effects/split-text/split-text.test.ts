import { describe, expect, it } from 'vitest';
import { splitText } from './split-text-logic';

describe('splitText', () => {
    it('groups characters by word', () => {
        expect(splitText('ab  cd', 'chars')).toEqual([
            { units: ['a', 'b'], line: false },
            { units: ['c', 'd'], line: false }
        ]);
    });
    it('splits words', () => {
        expect(splitText('one two', 'words').map((g) => g.units[0])).toEqual(['one', 'two']);
    });
    it('splits lines on newlines', () => {
        expect(splitText('a b\nc', 'lines')).toEqual([
            { units: ['a b'], line: true },
            { units: ['c'], line: true }
        ]);
    });
    it('keeps emoji as one character', () => {
        expect(splitText('a😀', 'chars')[0].units).toEqual(['a', '😀']);
    });
});
