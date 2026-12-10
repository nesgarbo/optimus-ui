/**
 * The queue of announcements for the live regions of the grid. A message goes out at once or after a delay that lets a burst of changes
 * (typing in a search box, holding a key) say it once. Nothing is announced before the grid is ready or after it is destroyed.
 */
import type { DataGridAnnouncement } from '@openng/optimus-ui/types/datagrid';

/** How long a count of rows waits after the last change of the filter, in ms. */
export const ROW_COUNT_ANNOUNCE_DELAY = 500;
/** How long a selection count waits after the last change, in ms. */
export const SELECTION_ANNOUNCE_DELAY = 250;
/** How many announcements the queue keeps. */
const QUEUE_LIMIT = 50;

/** The clock of the announcer, replaceable so a host can run timers its own way. */
export interface DataGridClock {
    clearTimeout(handle: unknown): void;
    setTimeout(fn: () => void, ms: number): unknown;
}

const REAL_CLOCK: DataGridClock = {
    clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
    setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms)
};

/** Collects the announcements of a grid. The Angular layer drains the queue into its live regions, or listens to `announcement`. */
export class DataGridAnnouncer {
    readonly #clock: DataGridClock;
    readonly #queue: DataGridAnnouncement[] = [];
    readonly #timers = new Map<string, unknown>();
    readonly #listeners = new Set<(announcement: DataGridAnnouncement) => void>();
    #id = 0;
    #ready = false;
    #destroyed = false;
    #lastText = '';

    constructor(clock: DataGridClock = REAL_CLOCK) {
        this.#clock = clock;
    }

    /** Lets announcements through. Before it, `announce` drops the message. */
    start(): void {
        this.#ready = true;
    }

    /** Stops announcing and cancels the pending messages. */
    destroy(): void {
        this.#destroyed = true;
        this.cancelAll();
        this.#listeners.clear();
        this.#queue.length = 0;
    }

    /** Calls `listener` with every announcement. Returns the function that stops it. */
    subscribe(listener: (announcement: DataGridAnnouncement) => void): () => void {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    }

    /** Announces a message. Returns the announcement, or null when the grid is not ready, is destroyed or the message is empty. */
    announce(text: string, politeness: 'polite' | 'assertive' = 'polite'): DataGridAnnouncement | null {
        if (!this.#ready || this.#destroyed || text === '') return null;
        const announcement: DataGridAnnouncement = { id: ++this.#id, politeness, repeated: text === this.#lastText, text };
        this.#lastText = text;
        this.#queue.push(announcement);
        if (this.#queue.length > QUEUE_LIMIT) this.#queue.shift();
        for (const listener of [...this.#listeners]) listener(announcement);
        return announcement;
    }

    /** Empties a live region: listeners get an announcement with no text. Nothing is queued. */
    empty(politeness: 'polite' | 'assertive'): void {
        if (!this.#ready || this.#destroyed) return;
        this.#lastText = '';
        const announcement: DataGridAnnouncement = { id: ++this.#id, politeness, repeated: false, text: '' };
        for (const listener of [...this.#listeners]) listener(announcement);
    }

    /**
     * Announces a message after `delay` ms, and replaces a message of the same `key` that has not gone out yet: a burst says its last text
     * once. `text` is read when the timer fires, so it describes the state then.
     */
    announceLater(key: string, text: () => string, delay: number, politeness: 'polite' | 'assertive' = 'polite'): void {
        if (this.#destroyed) return;
        this.cancel(key);
        this.#timers.set(
            key,
            this.#clock.setTimeout(() => {
                this.#timers.delete(key);
                this.announce(text(), politeness);
            }, delay)
        );
    }

    /** Cancels a message that waits for its delay. */
    cancel(key: string): void {
        const handle = this.#timers.get(key);
        if (handle === undefined) return;
        this.#clock.clearTimeout(handle);
        this.#timers.delete(key);
    }

    cancelAll(): void {
        for (const handle of this.#timers.values()) this.#clock.clearTimeout(handle);
        this.#timers.clear();
    }

    /** Whether a delayed message waits under a key. */
    isPending(key: string): boolean {
        return this.#timers.has(key);
    }

    /** The announcements not read yet, oldest first. Reading empties the queue. */
    drain(): DataGridAnnouncement[] {
        return this.#queue.splice(0);
    }

    /** The last text announced, or an empty string. */
    get last(): string {
        return this.#lastText;
    }

    /** Forgets the last text, so the next message is not marked as a repeat: a cancelled edit empties the region. */
    clear(): void {
        this.#lastText = '';
    }
}
