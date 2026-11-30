/** Escapes one reference token of a JSON Pointer (RFC 6901). */
export function pointerToken(token: string | number): string {
    return String(token).replace(/~/g, '~0').replace(/\//g, '~1');
}

/** Appends a token to a JSON Pointer. */
export function pointer(base: string, token: string | number): string {
    return `${base}/${pointerToken(token)}`;
}

/** Freezes a value and everything reachable from it. Records are frozen once, when they enter the store, so structural sharing is safe. */
export function deepFreeze<T>(value: T): T {
    if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;

    Object.freeze(value);

    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key]);

    return value;
}

/** Structural equality of JSON-like values. Identical references short-circuit, which makes comparing snapshots that share records cheap. */
export function deepEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;

    const aIsArray = Array.isArray(a);

    if (aIsArray !== Array.isArray(b)) return false;

    if (aIsArray) {
        const x = a as unknown[];
        const y = b as unknown[];

        if (x.length !== y.length) return false;

        for (let i = 0; i < x.length; i++) if (!deepEqual(x[i], y[i])) return false;

        return true;
    }

    const x = a as Record<string, unknown>;
    const y = b as Record<string, unknown>;
    const keys = Object.keys(x);

    if (keys.length !== Object.keys(y).length) return false;

    for (const key of keys) {
        if (!Object.prototype.hasOwnProperty.call(y, key) || !deepEqual(x[key], y[key])) return false;
    }

    return true;
}

/** A detached copy of JSON-like data. Callers have validated it already, so there are no cycles. */
export function cloneJson<T>(value: T): T {
    if (value === null || typeof value !== 'object') return value;

    if (Array.isArray(value)) return value.map(cloneJson) as unknown as T;

    const out: Record<string, unknown> = {};

    for (const key of Object.keys(value)) {
        // defineProperty keeps a `__proto__` key an own property instead of invoking the prototype setter.
        Object.defineProperty(out, key, { value: cloneJson((value as Record<string, unknown>)[key]), enumerable: true, writable: true, configurable: true });
    }

    return out as T;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;

    const proto = Object.getPrototypeOf(value);

    return proto === Object.prototype || proto === null;
}
