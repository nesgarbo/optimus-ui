import { Pipe, type PipeTransform } from '@angular/core';

/** A row of {@link DiagramIdentity}: the value and a key that stays with it while the list is rebuilt. */
export interface DiagramIdentityRow<T> {
    readonly key: symbol;
    readonly value: T;
}

function canonical(value: unknown): string {
    if (value === null || typeof value !== 'object') return typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean' ? typeof value + ':' + String(value) : String(value);

    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';

    return (
        '{' +
        Object.keys(value as object)
            .sort()
            .map((k) => JSON.stringify(k) + ':' + canonical((value as Record<string, unknown>)[k]))
            .join(',') +
        '}'
    );
}

/**
 * Stable diagnostic rows for an immutable array of serializable values (finite primitives, arrays and plain records). Equal values keep their
 * keys when the array is recreated or reordered, duplicates get distinct keys in the order they occur, and rows that disappear release theirs.
 * Prefer an ID owned by the producer of the values when there is one. Cyclic objects and class instances are not supported.
 *
 * @group Pipes
 */
@Pipe({ name: 'diagramIdentity', standalone: true })
export class DiagramIdentity implements PipeTransform {
    private keys = new Map<string, symbol[]>();
    private last: readonly unknown[] | null = null;
    private rows: DiagramIdentityRow<unknown>[] = [];

    transform<T>(items: readonly T[] | null | undefined): DiagramIdentityRow<T>[] {
        const list = items ?? [];

        if (list === this.last) return this.rows as DiagramIdentityRow<T>[];

        const next = new Map<string, symbol[]>();
        const seen = new Map<string, number>();
        const rows = list.map((value) => {
            const id = canonical(value);
            const occurrence = seen.get(id) ?? 0;

            seen.set(id, occurrence + 1);

            const pool = next.get(id) ?? [];
            const key = this.keys.get(id)?.[occurrence] ?? Symbol(id);

            pool.push(key);
            next.set(id, pool);

            return { key, value };
        });

        this.keys = next;
        this.last = list;
        this.rows = rows;

        return rows;
    }
}
