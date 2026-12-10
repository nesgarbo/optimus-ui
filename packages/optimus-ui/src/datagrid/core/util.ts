/**
 * Small pure helpers shared by the engine files. No Angular, no DOM.
 */
import type { DataGridKey } from '@openng/optimus-ui/types/datagrid';

/** Reads a field of a row, following a path such as `vendor.name`. A plain own property wins over the path of the same name. */
export function readPath(row: unknown, path: string): unknown {
    if (row === null || row === undefined) return undefined;
    const object = row as Record<string, unknown>;
    if (path in Object(object)) return object[path];
    if (path.indexOf('.') < 0) return object[path];
    let current: unknown = row;
    for (const part of path.split('.')) {
        if (current === null || current === undefined) return undefined;
        current = (current as Record<string, unknown>)[part];
    }
    return current;
}

/** Whether a value counts as empty for sorting and filtering: `null`, `undefined`, `''` or `NaN`. */
export function isEmptyValue(value: unknown): boolean {
    return value === null || value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value));
}

/** Structural equality for the values a filter or a state holds: primitives, dates, arrays, sets and plain objects. */
export function deepEqual(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
    if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
    if (Array.isArray(a) || Array.isArray(b)) {
        if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i])) return false;
        return true;
    }
    if (a instanceof Set || b instanceof Set) {
        if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) return false;
        for (const item of a) if (!b.has(item)) return false;
        return true;
    }
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    const keys = Object.keys(left);
    if (keys.length !== Object.keys(right).length) return false;
    for (const key of keys) {
        if (!(key in right) || !deepEqual(left[key], right[key])) return false;
    }
    return true;
}

/** Whether two sets hold the same members. */
export function sameSet<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): boolean {
    if (a === b) return true;
    if (a.size !== b.size) return false;
    for (const item of a) if (!b.has(item)) return false;
    return true;
}

/** Whether a value can be a row key. */
export function isKey(value: unknown): value is DataGridKey {
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint';
}

/** Clamps a number to a range; a NaN becomes the lower end. */
export function clamp(value: number, min: number, max: number): number {
    if (Number.isNaN(value)) return min;
    return Math.min(Math.max(value, min), max);
}

/** Replaces `{name}` placeholders in a text. A missing name is left as it is. */
export function fillText(template: string, params: Readonly<Record<string, string | number>> = {}): string {
    return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

/** A function that does nothing, for unsubscribe values that have nothing to undo. */
export const noop = (): void => undefined;

/** Reports an error once per message. */
export function createOnce(): (key: string) => boolean {
    const seen = new Set<string>();
    return (key) => {
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    };
}
