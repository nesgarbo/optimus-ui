/** Ids in `order` first (unknown ones dropped), then any remaining ids in their natural order. */
export function normalizeOrder(ids: readonly string[], order: readonly string[]): string[] {
    const known = new Set(ids);
    const seen = new Set<string>();
    const result: string[] = [];
    for (const id of order) if (known.has(id) && !seen.has(id)) (seen.add(id), result.push(id));
    for (const id of ids) if (!seen.has(id)) result.push(id);
    return result;
}

/** Exchange the positions of two ids. Returns the same array when nothing changes. */
export function swapOrder(order: readonly string[], a: string, b: string): string[] {
    const i = order.indexOf(a);
    const j = order.indexOf(b);
    if (i < 0 || j < 0 || i === j) return order.slice();
    const next = order.slice();
    next[i] = b;
    next[j] = a;
    return next;
}

/** The id `delta` positions away from `id`, clamped to the ends. Undefined when `id` is unknown. */
export function neighbour(order: readonly string[], id: string, delta: number): string | undefined {
    const i = order.indexOf(id);
    if (i < 0) return undefined;
    return order[Math.min(order.length - 1, Math.max(0, i + delta))];
}

/** Id of the first rect that contains the point, skipping `skip`. */
export function hitTest(rects: ReadonlyMap<string, { left: number; top: number; right: number; bottom: number }>, x: number, y: number, skip: string): string | undefined {
    for (const [id, r] of rects) if (id !== skip && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return id;
    return undefined;
}
