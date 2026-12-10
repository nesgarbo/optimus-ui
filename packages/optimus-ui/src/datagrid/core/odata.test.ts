import { describe, expect, it, vi } from 'vitest';
import type { DataGridRowsRequest } from '@openng/optimus-ui/types/datagrid';
import { odataCondition, odataFilter, odataOrderBy, odataSource, odataUrl } from './odata';

const request = (extra: Partial<DataGridRowsRequest> = {}): DataGridRowsRequest => ({ end: 50, filters: {}, signal: new AbortController().signal, sort: [], start: 0, ...extra });
const FIELDS = ['id', 'name', 'category', 'price'];
const decode = (url: string) => new URLSearchParams(url.slice(url.indexOf('?') + 1));

describe('odata url', () => {
    it('turns start and end into $skip and $top and asks for the count', () => {
        expect(odataUrl('/odata/Products', FIELDS, request({ end: 150, start: 100 }))).toBe('/odata/Products?$skip=100&$top=50&$count=true');
    });
    it('turns the sort into $orderby, for the fields the service knows', () => {
        const url = odataUrl(
            '/p',
            FIELDS,
            request({
                sort: [
                    { field: 'price', order: -1 },
                    { field: 'name', order: 1 },
                    { field: 'secret', order: 1 }
                ]
            })
        );
        expect(decode(url).get('$orderby')).toBe('price desc,name asc');
        expect(odataOrderBy([], FIELDS)).toBe('');
    });
    it('turns column filters into $filter with tolower for text and comparisons for numbers', () => {
        const url = odataUrl('/p', FIELDS, request({ filters: { name: { matchMode: 'contains', value: 'Blue' }, price: { matchMode: 'gte', value: 20 } } }));
        expect(decode(url).get('$filter')).toBe("contains(tolower(name),'blue') and price ge 20");
    });
    it('leaves out fields the service does not list and rules with an empty value', () => {
        const filter = odataFilter(request({ filters: { secret: { matchMode: 'equals', value: 'x' }, name: { matchMode: 'contains', value: '' }, category: 'Fit' } }), FIELDS);
        expect(filter).toBe("contains(tolower(category),'fit')");
    });
    it('writes every match mode', () => {
        expect(odataCondition('n', 'startsWith', 'ab')).toBe("startswith(tolower(n),'ab')");
        expect(odataCondition('n', 'endsWith', 'ab')).toBe("endswith(tolower(n),'ab')");
        expect(odataCondition('n', 'notContains', 'ab')).toBe("not contains(tolower(n),'ab')");
        expect(odataCondition('n', 'equals', 'Ab')).toBe("tolower(n) eq 'ab'");
        expect(odataCondition('n', 'notEquals', 4)).toBe('n ne 4');
        expect(odataCondition('n', 'lt', 4)).toBe('n lt 4');
        expect(odataCondition('n', 'lte', 4)).toBe('n le 4');
        expect(odataCondition('n', 'gt', 4)).toBe('n gt 4');
        expect(odataCondition('n', 'between', [1, 5])).toBe('(n ge 1 and n le 5)');
        expect(odataCondition('n', 'in', ['a', 'b'])).toBe("n in ('a','b')");
        expect(odataCondition('n', 'notIn', [1, 2])).toBe('not (n in (1,2))');
        expect(odataCondition('n', 'isEmpty', null)).toBe("(n eq null or n eq '')");
        expect(odataCondition('n', 'isNotEmpty', null)).toBe("(n ne null and n ne '')");
        expect(odataCondition('n', 'custom', 1)).toBeNull();
        expect(odataCondition('n', 'between', [1])).toBeNull();
        expect(odataCondition('n', 'in', [])).toBeNull();
    });
    it('escapes a quote in a value', () => {
        expect(odataCondition('n', 'contains', "O'Neil")).toBe("contains(tolower(n),'o''neil')");
    });
    it('writes dates and booleans', () => {
        const day = new Date(2026, 0, 5);
        expect(odataCondition('d', 'dateBefore', day)).toBe(`d lt ${day.toISOString()}`);
        expect(odataCondition('d', 'dateAfter', day)).toBe(`d gt ${day.toISOString()}`);
        expect(odataCondition('d', 'dateIs', day)).toMatch(/^\(d ge .* and d lt .*\)$/);
        expect(odataCondition('d', 'dateIsNot', day)).toMatch(/^not \(d ge/);
        expect(odataCondition('d', 'dateIs', 'x')).toBeNull();
        expect(odataCondition('ok', 'equals', true)).toBe('ok eq true');
    });
    it('combines the constraints of a field with their operator', () => {
        const filter = odataFilter(
            request({
                filters: {
                    price: {
                        constraints: [
                            { matchMode: 'lt', value: 10 },
                            { matchMode: 'gt', value: 500 }
                        ],
                        operator: 'or'
                    }
                }
            }),
            FIELDS
        );
        expect(filter).toBe('(price lt 10 or price gt 500)');
        expect(
            odataFilter(
                request({
                    filters: {
                        price: {
                            constraints: [
                                { matchMode: 'gt', value: 1 },
                                { matchMode: 'lt', value: 9 }
                            ],
                            operator: 'and'
                        }
                    }
                }),
                FIELDS
            )
        ).toBe('(price gt 1 and price lt 9)');
    });
    it('turns the global filter into an or over the fields it names', () => {
        const filter = odataFilter(request({ globalFilter: { fields: ['name', 'category', 'secret'], matchMode: 'contains', value: 'Bag' } }), FIELDS);
        expect(filter).toBe("(contains(tolower(name),'bag') or contains(tolower(category),'bag'))");
        expect(odataFilter(request({ globalFilter: { fields: [], matchMode: 'startsWith', value: 'b' } }), ['name'])).toBe("startswith(tolower(name),'b')");
    });
    it('turns the filter query into nested groups', () => {
        const filter = odataFilter(
            request({
                filterQuery: {
                    conditions: [
                        { field: 'price', matchMode: 'lt', value: 5 },
                        {
                            conditions: [
                                { field: 'name', matchMode: 'equals', value: 'a' },
                                { field: 'secret', matchMode: 'equals', value: 'z' },
                                { field: 'id', matchMode: 'gt', value: 1 }
                            ],
                            operator: 'or'
                        }
                    ],
                    operator: 'and'
                }
            }),
            FIELDS
        );
        expect(filter).toBe("(price lt 5 and (tolower(name) eq 'a' or id gt 1))");
    });
    it('encodes $filter and $orderby in the url', () => {
        const url = odataUrl('/p', FIELDS, request({ filters: { name: { matchMode: 'contains', value: 'a b&c' } }, sort: [{ field: 'price', order: 1 }] }));
        expect(url).not.toContain('%24');
        expect(url).toContain('$orderby=price%20asc');
        expect(url).toContain('%26');
    });
});

describe('odataSource', () => {
    it('sends the url and the signal and answers rows and the count of the service', async () => {
        const send = vi.fn(async () => ({ '@odata.count': 1234, value: [{ id: 1 }, { id: 2 }] }));
        const source = odataSource<{ id: number }>('/odata/Products', FIELDS, send);
        const req = request({ sort: [{ field: 'price', order: -1 }] });
        const answer = await source.getRows(req);
        expect(answer).toEqual({ rowCount: 1234, rows: [{ id: 1 }, { id: 2 }] });
        expect(send).toHaveBeenCalledWith(expect.stringContaining('$orderby=price%20desc'), req.signal);
    });
    it('answers hasMore when the service gives no count', async () => {
        const full = odataSource('/p', FIELDS, async () => ({ value: Array.from({ length: 50 }, () => ({})) }));
        expect(await full.getRows(request())).toMatchObject({ hasMore: true });
        const short = odataSource('/p', FIELDS, async () => ({ value: [{}] }));
        expect(await short.getRows(request())).toMatchObject({ hasMore: false });
    });
    it('uses fetch when no send is given and fails with the status', async () => {
        const fetchMock = vi.fn(async () => ({ json: async () => ({ '@odata.count': 1, value: [{ id: 9 }] }), ok: true, status: 200 }));
        vi.stubGlobal('fetch', fetchMock);
        try {
            const source = odataSource<{ id: number }>('/p', FIELDS);
            expect(await source.getRows(request())).toEqual({ rowCount: 1, rows: [{ id: 9 }] });
            expect(fetchMock).toHaveBeenCalledWith('/p?$skip=0&$top=50&$count=true', expect.objectContaining({ signal: expect.anything() }));
            fetchMock.mockResolvedValueOnce({ json: async () => ({}), ok: false, status: 500 } as never);
            await expect(source.getRows(request())).rejects.toThrow('500');
        } finally {
            vi.unstubAllGlobals();
        }
    });
});
