/**
 * A data source for an OData service: `odataSource(endpoint, fields, send)` turns the request of the grid into `$skip`, `$top`, `$orderby`,
 * `$filter` and `$count`, sends it, and returns `{ rows, rowCount }`. The grid knows no protocol; this is the few lines an adapter needs,
 * kept in the library as a helper. A GraphQL or REST service takes the same shape.
 */
import type { DataGridDataSource, DataGridFilterGroup, DataGridRowsRequest } from '@openng/optimus-ui/types/datagrid';

/** One page of an OData answer. */
export interface ODataPage<T = unknown> {
    '@odata.count'?: number;
    value: T[];
}

/** Sends a query and answers the page; `signal` is the one of the request, to pass to `fetch`. */
export type ODataSend<T> = (url: string, signal?: AbortSignal) => Promise<ODataPage<T>>;

function literal(value: unknown): string {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'number' || typeof value === 'bigint') return String(value);
    if (typeof value === 'boolean') return String(value);
    if (value === null || value === undefined) return 'null';
    return `'${String(value).replace(/'/g, "''")}'`;
}

function text(value: unknown): string {
    return `'${String(value).toLowerCase().replace(/'/g, "''")}'`;
}

/** One condition on a field as an OData filter expression, or null for a rule with nothing to filter on. */
export function odataCondition(field: string, matchMode: string, value: unknown): string | null {
    const isText = typeof value === 'string';
    const same = isText ? `tolower(${field})` : field;
    const operand = isText ? text(value) : literal(value);
    switch (matchMode) {
        case 'contains':
            return value === '' || value === null || value === undefined ? null : `contains(tolower(${field}),${text(value)})`;
        case 'notContains':
            return value === '' || value === null || value === undefined ? null : `not contains(tolower(${field}),${text(value)})`;
        case 'startsWith':
            return value === '' || value === null || value === undefined ? null : `startswith(tolower(${field}),${text(value)})`;
        case 'endsWith':
            return value === '' || value === null || value === undefined ? null : `endswith(tolower(${field}),${text(value)})`;
        case 'equals':
            return value === null || value === undefined || value === '' ? null : `${same} eq ${operand}`;
        case 'notEquals':
            return value === null || value === undefined || value === '' ? null : `${same} ne ${operand}`;
        case 'lt':
            return value === null || value === undefined ? null : `${field} lt ${literal(value)}`;
        case 'lte':
            return value === null || value === undefined ? null : `${field} le ${literal(value)}`;
        case 'gt':
            return value === null || value === undefined ? null : `${field} gt ${literal(value)}`;
        case 'gte':
            return value === null || value === undefined ? null : `${field} ge ${literal(value)}`;
        case 'between': {
            const [from, to] = Array.isArray(value) ? value : [];
            if (from === null || from === undefined || to === null || to === undefined) return null;
            return `(${field} ge ${literal(from)} and ${field} le ${literal(to)})`;
        }
        case 'in':
        case 'notIn': {
            if (!Array.isArray(value) || value.length === 0) return null;
            const list = `${field} in (${value.map(literal).join(',')})`;
            return matchMode === 'in' ? list : `not (${list})`;
        }
        case 'isEmpty':
            return `(${field} eq null or ${field} eq '')`;
        case 'isNotEmpty':
            return `(${field} ne null and ${field} ne '')`;
        case 'dateIs':
        case 'dateIsNot': {
            if (!(value instanceof Date)) return null;
            const start = new Date(value.getFullYear(), value.getMonth(), value.getDate());
            const end = new Date(value.getFullYear(), value.getMonth(), value.getDate() + 1);
            const inDay = `(${field} ge ${start.toISOString()} and ${field} lt ${end.toISOString()})`;
            return matchMode === 'dateIs' ? inDay : `not ${inDay}`;
        }
        case 'dateBefore':
            return value instanceof Date ? `${field} lt ${value.toISOString()}` : null;
        case 'dateAfter':
            return value instanceof Date ? `${field} gt ${value.toISOString()}` : null;
        default:
            return null;
    }
}

function fieldFilter(field: string, meta: unknown): string | null {
    if (meta === null || meta === undefined || meta === '') return null;
    if (typeof meta !== 'object' || meta instanceof Date || Array.isArray(meta)) return odataCondition(field, 'contains', meta);
    const item = meta as { constraints?: ReadonlyArray<{ matchMode?: string; value?: unknown }>; matchMode?: string; operator?: string; value?: unknown };
    const list = item.constraints ?? [{ matchMode: item.matchMode, value: item.value }];
    const parts = list.map((c) => odataCondition(field, c.matchMode ?? 'contains', c.value)).filter((part): part is string => part !== null);
    if (parts.length === 0) return null;
    return parts.length === 1 ? (parts[0] as string) : `(${parts.join(item.operator === 'or' ? ' or ' : ' and ')})`;
}

function queryFilter(group: DataGridFilterGroup, fields: readonly string[]): string | null {
    const parts: string[] = [];
    for (const item of group.conditions) {
        if ('conditions' in item) {
            const nested = queryFilter(item, fields);
            if (nested) parts.push(nested);
        } else if (fields.includes(item.field)) {
            const condition = odataCondition(item.field, item.matchMode, item.value);
            if (condition) parts.push(condition);
        }
    }
    if (parts.length === 0) return null;
    return parts.length === 1 ? (parts[0] as string) : `(${parts.join(group.operator === 'or' ? ' or ' : ' and ')})`;
}

/** The `$filter` of a request: its column filters, the global filter over the fields it names and the filter query, joined with `and`. */
export function odataFilter(request: Pick<DataGridRowsRequest, 'filterQuery' | 'filters' | 'globalFilter'>, fields: readonly string[]): string {
    const parts: string[] = [];
    for (const [field, meta] of Object.entries(request.filters ?? {})) {
        if (!fields.includes(field)) continue;
        const part = fieldFilter(field, meta);
        if (part) parts.push(part);
    }
    const global = request.globalFilter;
    if (global && global.value !== '' && global.value !== undefined && global.value !== null) {
        const searched = (global.fields.length > 0 ? global.fields : fields).filter((field) => fields.includes(field));
        const word = global.matchMode === 'startsWith' ? 'startswith' : 'contains';
        const any = searched.map((field) => `${word}(tolower(${field}),${text(global.value)})`);
        if (any.length > 0) parts.push(any.length === 1 ? (any[0] as string) : `(${any.join(' or ')})`);
    }
    if (request.filterQuery) {
        const query = queryFilter(request.filterQuery, fields);
        if (query) parts.push(query);
    }
    return parts.join(' and ');
}

/** The `$orderby` of a request: the sorted fields the service may be asked about. */
export function odataOrderBy(sort: DataGridRowsRequest['sort'], fields: readonly string[]): string {
    return sort
        .filter(({ field, order }) => fields.includes(field) && order !== 0)
        .map(({ field, order }) => `${field} ${order === 1 ? 'asc' : 'desc'}`)
        .join(',');
}

/** The query string of a request: `endpoint?$skip=0&$top=50&$count=true&$orderby=...&$filter=...`. */
export function odataUrl(endpoint: string, fields: readonly string[], request: DataGridRowsRequest): string {
    const order = odataOrderBy(request.sort, fields);
    const filter = odataFilter(request, fields);
    return `${endpoint}?$skip=${request.start}&$top=${request.end - request.start}&$count=true${order ? `&$orderby=${encodeURIComponent(order)}` : ''}${filter ? `&$filter=${encodeURIComponent(filter)}` : ''}`;
}

/**
 * A server data source over an OData endpoint. `fields` lists the fields the service may be asked about: other fields in a sort or a filter are
 * left out. `send` is application code (`fetch` or an HTTP client, with the signal of the request); without it the source uses `fetch`.
 */
export function odataSource<T>(endpoint: string, fields: readonly string[], send?: ODataSend<T>): DataGridDataSource<T> {
    const transport: ODataSend<T> =
        send ??
        (async (url, signal) => {
            const response = await fetch(url, { signal: signal ?? null });
            if (!response.ok) throw new Error(`The service answered ${response.status}`);
            return (await response.json()) as ODataPage<T>;
        });
    return {
        async getRows(request) {
            const page = await transport(odataUrl(endpoint, fields, request), request.signal);
            const count = page['@odata.count'];
            return typeof count === 'number' ? { rowCount: count, rows: page.value } : { hasMore: page.value.length === request.end - request.start, rows: page.value };
        }
    };
}
