/** Default column-span pattern for a given column count. */
export function defaultPattern(columns: number): number[] {
    switch (columns) {
        case 1:
            return [1];
        case 2:
            return [1, 2];
        case 3:
            return [1, 2, 2];
        case 4:
            return [1, 2, 2, 1];
        default:
            return Array.from({ length: Math.max(1, columns) }, (_, i) => (i % 2) + 1);
    }
}

/** Span for the item at `index`: its own value wins, then the repeating pattern, then 1. Never wider than `max`. */
export function spanAt(own: number | undefined, pattern: readonly number[], index: number, max = Infinity): number {
    const value = own ?? (pattern.length ? pattern[index % pattern.length] : 1) ?? 1;
    return Math.max(1, Math.min(Math.floor(value), max));
}
