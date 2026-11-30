import type { DiagramId } from '@openng/optimus-ui/types/diagram';

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

/** Whether `value` is a valid diagram ID: 1-128 ASCII letters, digits, dots, colons, underscores or hyphens, starting with a letter or digit. */
export function isValidDiagramId(value: unknown): value is DiagramId {
    return typeof value === 'string' && ID_PATTERN.test(value);
}

/**
 * Returns an ID that is not in `used`, built as `<prefix>-<n>` with the smallest `n` from 1 up. A numeric suffix already on the prefix is
 * dropped first so that repeated pastes of `node-3` give `node-1`, `node-2`, ... and not `node-3-1-1`. The result is never added to `used`.
 */
export function createDiagramId(prefix: string, used: ReadonlySet<string> | { has(id: string): boolean }): DiagramId {
    // An unusable prefix still has to yield a valid ID, so it falls back to a neutral base.
    let base = String(prefix)
        .replace(/-\d+$/, '')
        .replace(/[^A-Za-z0-9._:-]/g, '_')
        .replace(/^[^A-Za-z0-9]+/, '');

    if (!base) base = 'id';
    if (base.length > 100) base = base.slice(0, 100);

    for (let n = 1; ; n++) {
        const id = `${base}-${n}`;

        if (!used.has(id)) return id;
    }
}
