/**
 * Which groups, nodes or pivot groups are open. The state is the list of keys of the open ones, or nothing at all: until a key is written the
 * default depth decides (`defaultExpandedDepth`: 0 opens nothing, 1 the first level, -1 every level). The first change turns the default into
 * the list, so the keys a page saves and sets again give the same view.
 */

/** The state of the open rows of one kind. */
export class ExpansionState<K extends string | number | bigint> {
    #open: Set<K> | null = null;
    #depth = 0;
    #version = 0;

    /** Changes with every write. */
    get version(): number {
        return this.#version;
    }

    /** The depth above which rows start open, while no key was written. */
    get depth(): number {
        return this.#depth;
    }

    /** Whether the keys were written, so the default depth no longer decides. */
    get explicit(): boolean {
        return this.#open !== null;
    }

    /** Sets the default depth. Returns whether it changed. */
    setDepth(depth: number): boolean {
        const next = Number.isFinite(depth) ? Math.trunc(depth) : 0;
        if (next === this.#depth) return false;
        this.#depth = next;
        if (!this.#open) this.#version++;
        return true;
    }

    /** Whether the row of a key at a level (from 0) is open. */
    isOpen(key: K, level: number): boolean {
        return this.#open ? this.#open.has(key) : this.#depth < 0 || level < this.#depth;
    }

    /** The keys of the open rows, or null while the default depth decides. */
    keys(): readonly K[] | null {
        return this.#open ? [...this.#open] : null;
    }

    /** Makes the keys explicit from the rows that are open by default. */
    materialize(defaults: () => Iterable<K>): void {
        if (!this.#open) this.#open = new Set(defaults());
    }

    /** Sets the keys. Returns whether they changed. */
    set(keys: Iterable<K>): boolean {
        const next = new Set(keys);
        const before = this.#open;
        if (before && before.size === next.size && [...next].every((key) => before.has(key))) return false;
        this.#open = next;
        this.#version++;
        return true;
    }

    /** Opens or closes one key (call `materialize` first). Returns whether it changed. */
    write(key: K, open: boolean): boolean {
        const current = this.#open as Set<K>;
        if (current.has(key) === open) return false;
        if (open) current.add(key);
        else current.delete(key);
        this.#version++;
        return true;
    }

    /** Back to the default depth. */
    reset(): boolean {
        if (!this.#open) return false;
        this.#open = null;
        this.#version++;
        return true;
    }
}
