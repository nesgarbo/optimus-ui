import { type ColumnarSource, type ColumnVector, createColumnarSource } from '@openng/optimus-ui/datagrid';

export const LOG_LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
export const LOG_SERVICES = [
    'auth',
    'billing',
    'cart',
    'catalog',
    'checkout',
    'config',
    'email',
    'gateway',
    'identity',
    'inventory',
    'invoices',
    'media',
    'notifications',
    'orders',
    'payments',
    'pricing',
    'profiles',
    'recommendations',
    'reports',
    'search',
    'shipping',
    'sessions',
    'tax',
    'webhooks'
];

export interface GeneratedLogs {
    messages: string[];
    id: Int32Array;
    time: Float64Array;
    level: Uint8Array;
    service: Uint8Array;
    host: Uint8Array;
    message: Uint16Array;
    duration: Float32Array;
}

export function generateLogs() {
    const scope = self as unknown as { onmessage: ((event: { data: { rows: number } }) => void) | null; postMessage(message: unknown, transfer?: ArrayBuffer[]): void };

    scope.onmessage = ({ data: { rows } }) => {
        const hash = (i: number, salt: number) => {
            let h = Math.imul(i ^ salt, 0x2c1b3c6d);

            h ^= h >>> 12;
            h = Math.imul(h, 0x297a2d39);
            h ^= h >>> 15;

            return h >>> 0;
        };

        const subjects = ['request', 'token', 'session', 'payment', 'order', 'webhook', 'query', 'upload', 'job', 'message'];
        const tones = [
            { actions: ['Cached', 'Refreshed', 'Validated', 'Queued'], details: ['for tenant 17', 'from the replica', 'on the first try', 'with an empty body'] },
            { actions: ['Accepted', 'Completed', 'Queued', 'Refreshed', 'Validated'], details: ['for tenant 17', 'on the first try', 'from the replica', 'after 3 attempts'] },
            { actions: ['Retried', 'Timed out', 'Queued'], details: ['after 3 attempts', 'in the slow path', 'by the rate limiter', 'during failover'] },
            { actions: ['Rejected', 'Timed out', 'Dropped'], details: ['with status 502', 'past its deadline', 'during failover', 'by the rate limiter'] }
        ];
        const messages: string[] = [];
        const from: number[] = [];
        const size: number[] = [];

        for (const tone of tones) {
            from.push(messages.length);

            for (const action of tone.actions) {
                for (const subject of subjects) {
                    for (const detail of tone.details) messages.push(`${action} ${subject} ${detail}`);
                }
            }

            size.push(messages.length - from[from.length - 1]);
        }

        const id = new Int32Array(rows);
        const time = new Float64Array(rows);
        const level = new Uint8Array(rows);
        const service = new Uint8Array(rows);
        const host = new Uint8Array(rows);
        const message = new Uint16Array(rows);
        const duration = new Float32Array(rows);
        const start = Date.UTC(2026, 9, 1);
        const step = (7 * 86400000) / rows;

        for (let i = 0; i < rows; i++) {
            const roll = hash(i, 1) % 100;

            id[i] = i + 1;
            time[i] = start + Math.floor(i * step);
            level[i] = roll < 10 ? 0 : roll < 82 ? 1 : roll < 96 ? 2 : 3;
            service[i] = hash(i, 2) % 24;
            host[i] = hash(i, 3) % 128;
            message[i] = from[level[i]] + (hash(i, 4) % size[level[i]]);
            duration[i] = (hash(i, 5) % 20000) / 10;

            if ((i & 0x3ffff) === 0) scope.postMessage({ progress: i / rows });
        }

        scope.postMessage({ messages, id, time, level, service, host, message, duration }, [id.buffer, time.buffer, level.buffer, service.buffer, host.buffer, message.buffer, duration.buffer]);
    };
}

export function toLogSource(rows: number, g: GeneratedLogs): ColumnarSource {
    const hosts = Array.from({ length: 128 }, (_, i) => `node-${String(i).padStart(3, '0')}`);
    const columns: Record<string, ColumnVector> = {
        id: { type: 'number', values: g.id },
        time: { type: 'date', values: g.time },
        level: { type: 'string', codes: g.level, dictionary: LOG_LEVELS },
        service: { type: 'string', codes: g.service, dictionary: LOG_SERVICES },
        host: { type: 'string', codes: g.host, dictionary: hosts },
        message: { type: 'string', codes: g.message, dictionary: g.messages },
        duration: { type: 'number', values: g.duration }
    };

    return createColumnarSource(rows, columns, { validateCodes: false });
}
