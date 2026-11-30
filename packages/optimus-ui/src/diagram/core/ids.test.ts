import { describe, expect, it } from 'vitest';
import { createDiagramId, isValidDiagramId } from './ids';

describe('isValidDiagramId', () => {
    it('accepts 1-128 ASCII letters, digits, dots, colons, underscores and hyphens', () => {
        for (const id of ['a', 'A1', 'node-1', 'a.b:c_d-e', '9lives', 'x'.repeat(128)]) expect(isValidDiagramId(id)).toBe(true);
    });

    it('rejects empty, too long, badly started and non-ASCII IDs', () => {
        for (const id of ['', 'x'.repeat(129), '-a', '.a', '_a', ':a', 'a b', 'a/b', 'ñ', 'a\n']) expect(isValidDiagramId(id)).toBe(false);
    });

    it('rejects non-strings', () => {
        for (const id of [1, null, undefined, {}, []]) expect(isValidDiagramId(id)).toBe(false);
    });
});

describe('createDiagramId', () => {
    it('returns the first free numbered ID', () => {
        expect(createDiagramId('node', new Set())).toBe('node-1');
        expect(createDiagramId('node', new Set(['node-1', 'node-2']))).toBe('node-3');
    });

    it('drops a numeric suffix of the prefix before numbering', () => {
        expect(createDiagramId('node-7', new Set(['node-1']))).toBe('node-2');
    });

    it('always yields a valid ID, even from an unusable prefix', () => {
        expect(isValidDiagramId(createDiagramId('', new Set()))).toBe(true);
        expect(isValidDiagramId(createDiagramId('--ñ ñ/', new Set()))).toBe(true);
        expect(isValidDiagramId(createDiagramId('x'.repeat(500), new Set()))).toBe(true);
    });

    it('does not add the result to the used set', () => {
        const used = new Set<string>();

        createDiagramId('a', used);

        expect(used.size).toBe(0);
    });
});
