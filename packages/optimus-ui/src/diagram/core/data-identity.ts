import type { DiagramBusinessId, DiagramDataIdentity, DiagramReadonly, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { isPlainObject } from './utils';

/** The reserved extension that carries the ownership trace of a bound record. */
export const DIAGRAM_DATA_EXTENSION = 'primeuiData';

export const DIAGRAM_DATA_LIMITS = Object.freeze({ nodes: 1000, edges: 4000, identities: 10000, mutations: 1000, depth: 32, businessIdLength: 1024 });

export type DiagramDataKind = DiagramDataIdentity['kind'];

/** A failure of the binding that the caller reports as an `error` state, never as an exception. */
export class DiagramDataError extends Error {}

export interface DiagramDataIdentityTable {
    /** Identity key to allocated Diagram ID. */
    ids: Map<string, string>;
    /** Every ID ever allocated, kept after removal so it is not reused during the lifetime of the controller. */
    reserved: Set<string>;
}

export function isBusinessId(value: unknown): value is DiagramBusinessId {
    return (typeof value === 'string' && value.length > 0 && value.length <= DIAGRAM_DATA_LIMITS.businessIdLength) || (typeof value === 'number' && Number.isSafeInteger(value));
}

/** Number and string identities are distinct: `1` and `'1'` never share a key. */
export function identityKey(kind: DiagramDataKind, businessId: DiagramBusinessId): string {
    return `${kind}:${typeof businessId === 'number' ? 'n' : 's'}:${businessId}`;
}

export function createIdentityTable(): DiagramDataIdentityTable {
    return { ids: new Map(), reserved: new Set() };
}

/** Reads the reserved, inert ownership trace of a record. Other extensions of the application stay untouched. */
export function diagramDataIdentity(record: DiagramReadonly<{ extensions?: unknown }>): DiagramDataIdentity | undefined {
    const extensions = (record as { extensions?: unknown } | null | undefined)?.extensions;

    if (!isPlainObject(extensions)) return undefined;

    const tag = extensions[DIAGRAM_DATA_EXTENSION];

    if (!isPlainObject(tag)) return undefined;

    const { namespace, kind, businessId } = tag;

    if (typeof namespace !== 'string' || (kind !== 'node' && kind !== 'edge' && kind !== 'hierarchy') || !isBusinessId(businessId)) return undefined;

    return { namespace, kind, businessId };
}

export interface DiagramDataOwned {
    collection: 'nodes' | 'connectors';
    id: string;
    kind: DiagramDataKind;
    businessId: DiagramBusinessId;
    pageId: string;
    layerId: string;
}

/**
 * Collects the records of the store that carry this namespace's trace and adopts their identities into the table, so that a new controller
 * keeps the IDs of an earlier one. Throws when two records claim one identity or an identity points at another ID.
 */
export function collectOwned(store: DiagramStore, namespace: string, table: DiagramDataIdentityTable): Map<string, DiagramDataOwned> {
    const owned = new Map<string, DiagramDataOwned>();
    const snapshot = store.getSnapshot();
    const scan = (collection: 'nodes' | 'connectors') => {
        for (const record of snapshot[collection]) {
            const identity = diagramDataIdentity(record);

            if (!identity || identity.namespace !== namespace) continue;

            if ((collection === 'nodes') !== (identity.kind === 'node')) throw new DiagramDataError('A bound record has an identity kind that does not match its collection.');

            const key = identityKey(identity.kind, identity.businessId);
            const known = table.ids.get(key);

            if (known !== undefined && known !== record.id) throw new DiagramDataError('Two records claim the same business identity.');

            if (known === undefined) {
                if (table.ids.size >= DIAGRAM_DATA_LIMITS.identities) throw new DiagramDataError('The binding retains too many identities.');

                table.ids.set(key, record.id);
                table.reserved.add(record.id);
            }

            owned.set(record.id, { collection, id: record.id, kind: identity.kind, businessId: identity.businessId, pageId: record.pageId, layerId: record.layerId });
        }
    };

    scan('nodes');
    scan('connectors');

    return owned;
}

export interface CloneOptions {
    /** Strict: inert JSON only. Lenient: rows of the application, where functions and non-finite numbers pass through. */
    strict: boolean;
}

const MAX_DEPTH = 400;
const MAX_VALUES = 500000;

/** A detached copy of a value; an object property that is `undefined` is dropped. Throws a {@link DiagramDataError} on anything unsafe. */
export function cloneData(value: unknown, what: string, options: CloneOptions): unknown {
    const stack = new Set<object>();
    let values = 0;
    const walk = (input: unknown, depth: number): unknown => {
        if (++values > MAX_VALUES) throw new DiagramDataError(`${what} has too many values.`);

        if (input === null || typeof input === 'boolean' || typeof input === 'string') return input;

        if (typeof input === 'number') {
            if (!Number.isFinite(input) && options.strict) throw new DiagramDataError(`${what} contains a non-finite number.`);

            return input;
        }

        if (typeof input === 'function') {
            if (options.strict) throw new DiagramDataError(`${what} contains a function.`);

            return input;
        }

        if (input === undefined) {
            if (options.strict) throw new DiagramDataError(`${what} contains an undefined value.`);

            return input;
        }

        if (typeof input !== 'object') throw new DiagramDataError(`${what} contains an unsupported ${typeof input} value.`);

        if (depth > MAX_DEPTH) throw new DiagramDataError(`${what} is nested too deeply.`);

        if (stack.has(input)) throw new DiagramDataError(`${what} contains a cycle.`);

        if (!options.strict && input instanceof Date) return new Date(input.getTime());

        stack.add(input);

        try {
            if (Array.isArray(input)) return input.map((item) => walk(item, depth + 1));

            if (options.strict && !isPlainObject(input)) throw new DiagramDataError(`${what} contains an object that is not plain JSON.`);

            const out: Record<string, unknown> = {};

            for (const key of Object.keys(input)) {
                const descriptor = Object.getOwnPropertyDescriptor(input, key);

                if (descriptor && (descriptor.get || descriptor.set) && options.strict) throw new DiagramDataError(`${what} contains a getter.`);

                const raw = (input as Record<string, unknown>)[key];

                if (raw === undefined) continue;

                const item = walk(raw, depth + 1);

                Object.defineProperty(out, key, { value: item, enumerable: true, writable: true, configurable: true });
            }

            return out;
        } finally {
            stack.delete(input);
        }
    };

    return walk(value, 0);
}
