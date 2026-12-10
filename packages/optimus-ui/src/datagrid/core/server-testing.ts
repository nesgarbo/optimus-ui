/**
 * A simulated server for the tests of the data plugins. Not exported from the entry point.
 */
import type { DataGridBlockRequest, DataGridBlockResponse, DataGridBlockSource } from '@openng/optimus-ui/types/datagrid';

export interface MockRow {
    id: number;
    name: string;
    category: string;
    price: number;
}

const CATEGORIES = ['Accessories', 'Clothing', 'Electronics', 'Fitness'];

export function mockRows(count: number): MockRow[] {
    return Array.from({ length: count }, (_, i) => ({ category: CATEGORIES[i % 4] as string, id: i + 1, name: `Item ${i + 1}`, price: 10 + ((i * 37) % 90) }));
}

export interface MockServer {
    readonly requests: DataGridBlockRequest<AbortSignal>[];
    readonly aborted: number[];
    rows: MockRow[];
    /** Rejects the next requests with this error while set. */
    failWith: Error | null;
    /** Holds every answer until `release()`. */
    hold: boolean;
    /** Leave `rowCount` out of the answers (infinite scroll). */
    withoutCount: boolean;
    /** Send `hasMore` instead of `rowCount`. */
    useHasMore: boolean;
    release: () => void;
    source: DataGridBlockSource<unknown, AbortSignal>;
}

/** A source over `rows` that sorts by the request's sort and filters `name` with `contains`. Answers in a microtask unless held. */
export function createMockServer(count: number): MockServer {
    const pending: Array<() => void> = [];
    const server: MockServer = {
        aborted: [],
        failWith: null,
        hold: false,
        useHasMore: false,
        withoutCount: false,
        release: () => {
            for (const run of pending.splice(0)) run();
        },
        requests: [],
        rows: mockRows(count),
        source: {
            getRows: (request) => {
                server.requests.push(request);
                return new Promise<DataGridBlockResponse<unknown>>((resolve, reject) => {
                    const answer = (): void => {
                        if (request.signal.aborted) {
                            server.aborted.push(request.start);
                            reject(new DOMException('aborted', 'AbortError'));
                            return;
                        }
                        if (server.failWith) {
                            reject(server.failWith);
                            return;
                        }
                        let rows = [...server.rows];
                        const name = (request.filters as Record<string, { value?: string } | string | undefined>)['name'];
                        const needle = typeof name === 'string' ? name : name?.value;
                        if (needle) rows = rows.filter((row) => row.name.toLowerCase().includes(String(needle).toLowerCase()));
                        for (const meta of [...request.sort].reverse()) {
                            rows.sort((a, b) => {
                                const x = a[meta.field as keyof MockRow];
                                const y = b[meta.field as keyof MockRow];
                                return (x < y ? -1 : x > y ? 1 : 0) * meta.order;
                            });
                        }
                        const slice = rows.slice(request.start, request.end);
                        if (server.withoutCount) resolve({ rows: slice });
                        else if (server.useHasMore) resolve({ hasMore: request.end < rows.length, rows: slice });
                        else resolve({ rowCount: rows.length, rows: slice });
                    };
                    if (server.hold) pending.push(answer);
                    else queueMicrotask(answer);
                    request.signal.addEventListener('abort', () => {
                        if (server.hold) return;
                    });
                });
            }
        }
    };
    return server;
}

/** Lets the promises of the data source settle. */
export async function settle(times = 5): Promise<void> {
    for (let i = 0; i < times; i++) await new Promise<void>((resolve) => queueMicrotask(resolve));
}

/** A scheduler the test runs by hand. */
export function manualScheduler(): { schedule: (callback: () => void, delay: number) => () => void; run: () => void; pending: () => number; delays: number[] } {
    let queue: Array<{ callback: () => void; live: boolean }> = [];
    const delays: number[] = [];
    return {
        delays,
        pending: () => queue.filter((item) => item.live).length,
        run: () => {
            const now = queue;
            queue = [];
            for (const item of now) if (item.live) item.callback();
        },
        schedule: (callback, delay) => {
            delays.push(delay);
            const item = { callback, live: true };
            queue.push(item);
            return () => {
                item.live = false;
            };
        }
    };
}
