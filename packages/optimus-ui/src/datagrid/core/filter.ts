/**
 * Filtering: column filters by field with match modes for text, numbers, dates, booleans and lists, the global filter, the filter query
 * (groups with AND and OR), custom match functions, the set filter's distinct values and the row filter. `filterPlugin()` is built in.
 */
import type {
    DataGridCollation,
    DataGridColumnFilterMeta,
    DataGridDataType,
    DataGridDistinctOptions,
    DataGridDistinctValues,
    DataGridFieldFilter,
    DataGridFilterApi,
    DataGridFilterCondition,
    DataGridFilterConstraint,
    DataGridFilterPlan,
    DataGridFilterFunction,
    DataGridFilterGroup,
    DataGridFilterMatchMode,
    DataGridFilterMeta,
    DataGridFilterOperator,
    DataGridFilterOptions,
    DataGridFilterStats,
    DataGridPlugin,
    DataGridProcessContext,
    DataGridRowFilter,
    DataGridRowFilterApi,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { foldText, startOfDay, startOfNextDay, toDateValue, toTime } from './format';
import { defineDataGridPlugin, withPluginOptions } from './plugin';
import { createRowIndex } from './rows';
import { mergeAscending } from './live-patch';
import { deepEqual, isEmptyValue, readPath } from './util';

/** The match mode names, as constants. */
export const FilterMatchMode = {
    StartsWith: 'startsWith',
    Contains: 'contains',
    NotContains: 'notContains',
    EndsWith: 'endsWith',
    Equals: 'equals',
    NotEquals: 'notEquals',
    In: 'in',
    Lt: 'lt',
    Lte: 'lte',
    Gt: 'gt',
    Gte: 'gte',
    Between: 'between',
    DateIs: 'dateIs',
    DateIsNot: 'dateIsNot',
    DateBefore: 'dateBefore',
    DateAfter: 'dateAfter',
    Custom: 'custom'
} as const;

/** The filter operators, as constants. */
export const FilterOperator = { And: 'and', Or: 'or' } as const;

/** The modes a filter offers for a data type, in the order a menu lists them. The first is the default of a new constraint. */
export const DATA_GRID_MATCH_MODES: Readonly<Record<'text' | 'number' | 'date' | 'boolean', readonly DataGridFilterMatchMode[]>> = {
    text: ['startsWith', 'contains', 'notContains', 'endsWith', 'equals', 'notEquals', 'in', 'isEmpty', 'isNotEmpty'],
    number: ['equals', 'notEquals', 'lt', 'lte', 'gt', 'gte', 'between', 'in', 'isEmpty', 'isNotEmpty'],
    date: ['dateIs', 'dateIsNot', 'dateBefore', 'dateAfter', 'between', 'isEmpty', 'isNotEmpty'],
    boolean: ['equals', 'notEquals']
};

/** Which family of modes a data type uses. */
export function matchModeFamily(dataType: DataGridDataType | 'text' | 'numeric' | undefined): 'text' | 'number' | 'date' | 'boolean' {
    switch (dataType) {
        case 'number':
        case 'numeric':
        case 'bigint':
            return 'number';
        case 'date':
            return 'date';
        case 'boolean':
            return 'boolean';
        default:
            return 'text';
    }
}

/** The modes a filter offers for a data type. */
export function matchModesFor(dataType: DataGridDataType | 'text' | 'numeric' | undefined): readonly DataGridFilterMatchMode[] {
    return DATA_GRID_MATCH_MODES[matchModeFamily(dataType)];
}

/** The mode a bare filter value is read with: `contains` for text, `equals` for numbers and booleans, `dateIs` for dates. */
export function defaultMatchMode(dataType: DataGridDataType | 'text' | 'numeric' | undefined): DataGridFilterMatchMode {
    const family = matchModeFamily(dataType);
    return family === 'text' ? 'contains' : family === 'date' ? 'dateIs' : 'equals';
}

/** Whether an item of a filter query is a group. */
export function isDataGridFilterGroup(item: DataGridFilterCondition | DataGridFilterGroup): item is DataGridFilterGroup {
    return item !== null && typeof item === 'object' && 'conditions' in item;
}

function isMetaObject(raw: unknown): raw is DataGridColumnFilterMeta {
    if (raw === null || typeof raw !== 'object' || raw instanceof Date || Array.isArray(raw)) return false;
    return 'constraints' in raw || 'matchMode' in raw || 'value' in raw || 'operator' in raw;
}

/** Whether a value counts as empty for a rule: `null`, `undefined`, `''`, a `between` pair with an end missing, an empty list. */
export function isEmptyFilterValue(value: unknown, matchMode: string): boolean {
    if (matchMode === 'in' || matchMode === 'notIn') return !Array.isArray(value) ? isEmptyValue(value) : value.length === 0;
    if (matchMode === 'between') return !Array.isArray(value) || value.length < 2 || isEmptyValue(value[0]) || isEmptyValue(value[1]);
    return value === null || value === undefined || value === '';
}

/** Whether a rule filters: a rule with an empty value does not, except `isEmpty` and `isNotEmpty`, which always apply. */
export function isActiveRule(rule: DataGridFilterConstraint): boolean {
    if (rule.matchMode === 'isEmpty' || rule.matchMode === 'isNotEmpty') return true;
    return !isEmptyFilterValue(rule.value, rule.matchMode);
}

/** Reads the filter of a field in any of its forms (one constraint, constraints with an operator, a bare value). Null when it has none. */
export function normalizeFieldFilter(raw: unknown, dataType?: DataGridDataType | 'text' | 'numeric'): DataGridFieldFilter | null {
    if (raw === null || raw === undefined) return null;
    if (isMetaObject(raw)) {
        const operator: DataGridFilterOperator = raw.operator === 'or' ? 'or' : 'and';
        const rules: DataGridFilterConstraint[] = raw.constraints
            ? raw.constraints.map((c) => ({ matchMode: c.matchMode ?? defaultMatchMode(dataType), value: c.value }))
            : [{ matchMode: raw.matchMode ?? defaultMatchMode(dataType), value: raw.value }];
        return { operator, rules };
    }
    if (Array.isArray(raw)) return { operator: 'and', rules: [{ matchMode: 'in', value: raw }] };
    return { operator: 'and', rules: [{ matchMode: defaultMatchMode(dataType), value: raw }] };
}

/** What a compiled rule needs to know about the grid. */
export interface DataGridRuleContext {
    readonly collation: DataGridCollation;
    readonly dataType: DataGridDataType;
    readonly functions: ReadonlyMap<string, DataGridFilterFunction>;
    readonly locale: string | undefined;
    readonly onError: (message: string, error?: unknown) => void;
}

const NUMERIC_TEXT = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

function numberOf(value: unknown, fromText: boolean): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'bigint') return Number(value);
    if (fromText && typeof value === 'string' && NUMERIC_TEXT.test(value.trim())) return Number(value);
    return Number.NaN;
}

/** Strict equality of a cell and a filter item. Objects and arrays are equal by value; text cells of a number or date column compare by reading. */
function sameValue(cell: unknown, item: unknown, dataType: DataGridDataType): boolean {
    if (dataType === 'number' || dataType === 'bigint') {
        const a = numberOf(cell, typeof cell === 'string' && typeof item === 'string');
        const b = numberOf(item, typeof cell === 'string' && typeof item === 'string');
        if (!Number.isNaN(a) && !Number.isNaN(b)) return a === b;
        return deepEqual(cell, item);
    }
    if (dataType === 'date') {
        if (typeof cell === 'string' && typeof item === 'string') {
            const a = toDateValue(cell);
            const b = toDateValue(item);
            if (a && b) return a.time === b.time;
        }
        if (cell instanceof Date && item instanceof Date) return cell.getTime() === item.getTime();
    }
    return deepEqual(cell, item);
}

function isBlankCell(cell: unknown): boolean {
    return cell === null || cell === undefined || cell === '' || (typeof cell === 'number' && Number.isNaN(cell));
}

/** Compiles one rule into a test of a cell value. */
export function compileRule(rule: DataGridFilterConstraint, ctx: DataGridRuleContext): (cell: unknown) => boolean {
    const mode = rule.matchMode;
    const value = rule.value;
    const { collation, dataType } = ctx;
    switch (mode) {
        case 'isEmpty':
            return (cell) => cell === null || cell === undefined || (dataType === 'string' && cell === '');
        case 'isNotEmpty':
            return (cell) => !(cell === null || cell === undefined || (dataType === 'string' && cell === ''));
        case 'contains':
        case 'notContains':
        case 'startsWith':
        case 'endsWith': {
            const needle = foldText(String(value), ctx.locale);
            return (cell) => {
                if (isBlankCell(cell)) return mode === 'notContains';
                const hay = foldText(cell instanceof Date ? String(cell.getTime()) : String(cell), ctx.locale);
                switch (mode) {
                    case 'contains':
                        return hay.includes(needle);
                    case 'notContains':
                        return !hay.includes(needle);
                    case 'startsWith':
                        return hay.startsWith(needle);
                    default:
                        return hay.endsWith(needle);
                }
            };
        }
        case 'equals':
        case 'notEquals': {
            const negate = mode === 'notEquals';
            const folded = typeof value === 'string' && dataType === 'string' ? foldText(value, ctx.locale) : undefined;
            return (cell) => {
                if (isBlankCell(cell)) return negate;
                const same = folded !== undefined && typeof cell === 'string' ? foldText(cell, ctx.locale) === folded : sameValue(cell, value, dataType);
                return negate ? !same : same;
            };
        }
        case 'in':
        case 'notIn': {
            const list = Array.isArray(value) ? value : [value];
            const test = (cell: unknown): boolean => {
                for (const item of list) {
                    if (item === null || item === undefined) {
                        if (cell === null || cell === undefined) return true;
                        continue;
                    }
                    if (item === '') {
                        if (cell === '') return true;
                        continue;
                    }
                    if (isBlankCell(cell)) continue;
                    if (sameValue(cell, item, dataType)) return true;
                }
                return false;
            };
            return mode === 'in' ? test : (cell) => !test(cell);
        }
        case 'lt':
        case 'lte':
        case 'gt':
        case 'gte': {
            const holds = (c: number): boolean => (mode === 'lt' ? c < 0 : mode === 'lte' ? c <= 0 : mode === 'gt' ? c > 0 : c >= 0);
            if (dataType === 'date') {
                const target = toTime(value);
                return (cell) => !isBlankCell(cell) && !Number.isNaN(toTime(cell)) && holds(Math.sign(toTime(cell) - target));
            }
            if (dataType === 'number' || dataType === 'bigint') {
                const target = numberOf(value, true);
                return (cell) => {
                    if (isBlankCell(cell)) return false;
                    const n = numberOf(cell, true);
                    return !Number.isNaN(n) && !Number.isNaN(target) && holds(Math.sign(n - target));
                };
            }
            return (cell) => !isBlankCell(cell) && holds(collation.compare(String(cell), String(value)));
        }
        case 'between': {
            const [min, max] = value as [unknown, unknown];
            if (dataType === 'date') {
                const lo = toDateValue(min);
                const hi = toDateValue(max);
                const from = lo ? (lo.day ? lo.time : lo.time) : Number.NaN;
                const to = hi ? (hi.day ? startOfNextDay(hi.time) - 1 : hi.time) : Number.NaN;
                return (cell) => {
                    if (isBlankCell(cell)) return false;
                    const t = toTime(cell);
                    return !Number.isNaN(t) && t >= from && t <= to;
                };
            }
            if (dataType === 'number' || dataType === 'bigint') {
                const lo = numberOf(min, true);
                const hi = numberOf(max, true);
                return (cell) => {
                    if (isBlankCell(cell)) return false;
                    const n = numberOf(cell, true);
                    return !Number.isNaN(n) && n >= lo && n <= hi;
                };
            }
            return (cell) => !isBlankCell(cell) && collation.compare(String(cell), String(min)) >= 0 && collation.compare(String(cell), String(max)) <= 0;
        }
        case 'dateIs':
        case 'dateIsNot':
        case 'dateBefore':
        case 'dateAfter': {
            const target = toDateValue(value);
            if (!target) return () => false;
            const start = target.day ? startOfDay(target.time) : target.time;
            const next = target.day ? startOfNextDay(target.time) : target.time;
            return (cell) => {
                const t = isBlankCell(cell) ? Number.NaN : toTime(cell);
                if (Number.isNaN(t)) return mode === 'dateIsNot';
                switch (mode) {
                    case 'dateIs':
                        return target.day ? t >= start && t < next : t === target.time;
                    case 'dateIsNot':
                        return target.day ? !(t >= start && t < next) : t !== target.time;
                    case 'dateBefore':
                        return t < start;
                    default:
                        return target.day ? t >= next : t > target.time;
                }
            };
        }
        default: {
            const fn = ctx.functions.get(mode);
            if (!fn) {
                ctx.onError(`the match mode "${mode}" is neither built in nor registered, so it matches no row`);
                return () => false;
            }
            let reported = false;
            return (cell) => {
                try {
                    return fn(cell, value, ctx.locale) === true;
                } catch (error) {
                    if (!reported) {
                        reported = true;
                        ctx.onError(`the filter function "${mode}" threw`, error);
                    }
                    return false;
                }
            };
        }
    }
}

/** The state the filter plugin keeps in its `filters` slice. */
export interface DataGridFilterState {
    readonly global: DataGridGlobalFilterState | null;
    readonly id: number;
    readonly meta: DataGridFilterMeta;
    readonly query: DataGridFilterGroup | null;
}

interface DataGridGlobalFilterState {
    readonly fields: readonly string[] | undefined;
    readonly matchMode: 'contains' | 'startsWith';
    readonly value: string;
}

interface Internals {
    readonly filteredExcluding: (field: string | null) => RowIndex;
}

const INTERNALS = new WeakMap<object, Internals>();

/** The built in filter plugin. `filterPlugin({ functions })` later in the list replaces it and registers custom match functions. */
export function filterPlugin(options?: DataGridFilterOptions): DataGridPlugin<DataGridFilterOptions, DataGridFilterApi> {
    const plugin = defineDataGridPlugin<DataGridFilterOptions, DataGridFilterApi>(
        'filter',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ filters: { global: null, id: 0, meta: {}, query: null } as DataGridFilterState }, { core: true });
            const functions = new Map<string, DataGridFilterFunction>(Object.entries(context.options?.functions ?? {}));
            let functionsVersion = 0;
            const stats: DataGridFilterStats = { rowEvaluations: 0, walks: 0 };
            let id = 0;
            let reportedCache = new Set<string>();

            const dataTypeOf = (field: string): DataGridDataType => engine.getDataType(field);
            const onError = (message: string, error?: unknown): void => {
                if (reportedCache.has(message)) return;
                reportedCache.add(message);
                engine.reportProblem('filter', message, error);
            };

            const commit = (next: Omit<DataGridFilterState, 'id'>, changed: { meta?: boolean; query?: boolean; global?: boolean }): void => {
                state.filters = { ...next, id: ++id };
                engine.events.emit('filter', { filters: next.meta, ...(next.query ? { filterQuery: next.query } : {}) });
                if (changed.meta) engine.events.emit('filtersChange', next.meta);
                if (changed.query) engine.events.emit('filterQueryChange', next.query);
                if (changed.global) engine.events.emit('globalFilterChange', next.global?.value || undefined);
            };

            const fieldFilter = (field: string): DataGridFieldFilter | null => normalizeFieldFilter(state.filters.meta[field], dataTypeOf(field));

            const setField = (field: string, filter: DataGridColumnFilterMeta | null): void => {
                const meta: Record<string, unknown> = { ...state.filters.meta };
                if (filter === null) delete meta[field];
                else meta[field] = filter;
                if (deepEqual(meta, state.filters.meta)) return;
                commit({ ...state.filters, meta }, { meta: true });
            };

            const asMeta = (field: string): DataGridColumnFilterMeta => {
                const normalized = fieldFilter(field);
                if (!normalized) return { operator: 'and', constraints: [] };
                return { operator: normalized.operator, constraints: normalized.rules.map((rule) => ({ ...rule })) };
            };

            const api: DataGridFilterApi = {
                addConstraint(field, matchMode) {
                    const meta = asMeta(field);
                    const mode = matchMode ?? (matchModesFirst(dataTypeOf(field)) as DataGridFilterMatchMode);
                    setField(field, { ...meta, constraints: [...(meta.constraints ?? []), { matchMode: mode, value: null }] });
                },
                clearFieldFilter(field) {
                    const normalized = fieldFilter(field);
                    if (!normalized) return;
                    setField(field, { operator: normalized.operator, constraints: normalized.rules.map((rule) => ({ matchMode: rule.matchMode, value: null })) });
                },
                clearFilters() {
                    const filters = state.filters;
                    if (Object.keys(filters.meta).length === 0 && !filters.query && !filters.global) return;
                    commit({ global: null, meta: {}, query: null }, { global: filters.global !== null, meta: true, query: filters.query !== null });
                },
                failingFilters(row) {
                    const ctx = engine.createProcessContext(engine.getSourceRows());
                    const filters = state.filters;
                    const columns: string[] = [];
                    for (const field of Object.keys(filters.meta)) {
                        const normalized = normalizeFieldFilter(filters.meta[field], dataTypeOf(field));
                        if (!normalized) continue;
                        // A rule that runs a function is never named as a reason.
                        if (normalized.rules.some((rule) => rule.matchMode === 'custom' || functions.has(String(rule.matchMode)))) continue;
                        const test = compile(field, normalized, ctx);
                        if (test && !test(row)) columns.push(field);
                    }
                    let query = false;
                    if (filters.query) {
                        const test = compileQuery(filters.query, ctx);
                        if (test && !test(row)) query = true;
                    }
                    let global = false;
                    if (filters.global && filters.global.value !== '') global = !compileGlobal(filters.global, ctx)(row);
                    return { columns, global, query };
                },
                getFieldFilterMeta(field) {
                    const normalized = fieldFilter(field);
                    if (!normalized) return { value: null, matchMode: 'contains' };
                    if (normalized.rules.length === 1 && normalized.operator === 'and') {
                        const rule = normalized.rules[0] as DataGridFilterConstraint;
                        return { value: rule.value, matchMode: rule.matchMode };
                    }
                    return { operator: normalized.operator, constraints: normalized.rules };
                },
                getFilteredRows: () => {
                    engine.getRowIndex();
                    return (context.cache['filtered'] as RowIndex | null | undefined) ?? null;
                },
                getFilterQuery: () => state.filters.query,
                getFilters: () => state.filters.meta,
                getGlobalFilter() {
                    const global = state.filters.global;
                    if (!global) return null;
                    return { fields: global.fields ?? engine.options.globalFilterFields ?? engine.columns.visible(), matchMode: global.matchMode, value: global.value };
                },
                getStats: () => stats,
                hasFilterValue(field) {
                    return (fieldFilter(field)?.rules ?? []).some(isActiveRule);
                },
                isFiltered() {
                    const { meta, query, global } = state.filters;
                    return Object.keys(meta).some((field) => (normalizeFieldFilter(meta[field], dataTypeOf(field))?.rules ?? []).some(isActiveRule)) || (query !== null && queryIsActive(query)) || (global !== null && global.value !== '');
                },
                registeredModes: () => [...functions.keys()],
                registerFunction(name, fn) {
                    functions.set(name, fn);
                    functionsVersion++;
                    context.touch('filters');
                    engine.invalidateStages();
                    return () => {
                        if (functions.get(name) === fn) {
                            functions.delete(name);
                            functionsVersion++;
                            engine.invalidateStages();
                        }
                    };
                },
                removeConstraint(field, index) {
                    const meta = asMeta(field);
                    const constraints = (meta.constraints ?? []).filter((_, i) => i !== index);
                    setField(field, constraints.length ? { ...meta, constraints } : null);
                },
                setConstraint(field, index, value, matchMode) {
                    const meta = asMeta(field);
                    const constraints = [...(meta.constraints ?? [])];
                    const current = constraints[index];
                    if (!current) return;
                    constraints[index] = { matchMode: matchMode ?? current.matchMode, value };
                    setField(field, { ...meta, constraints });
                },
                setConstraintMatchMode(field, index, matchMode) {
                    const meta = asMeta(field);
                    const constraints = [...(meta.constraints ?? [])];
                    const current = constraints[index];
                    if (!current) return;
                    constraints[index] = { matchMode, value: current.value };
                    setField(field, { ...meta, constraints });
                },
                setFieldFilter(field, meta) {
                    setField(field, meta);
                },
                setFilterQuery(query) {
                    if (deepEqual(query, state.filters.query)) return;
                    commit({ ...state.filters, query }, { query: true });
                },
                setFilters(meta) {
                    const clean: Record<string, unknown> = {};
                    for (const [field, value] of Object.entries(meta ?? {})) if (value !== null && value !== undefined) clean[field] = value;
                    if (deepEqual(clean, state.filters.meta)) return;
                    commit({ ...state.filters, meta: clean }, { meta: true });
                },
                setGlobalFilter(value, fields, matchMode = 'contains') {
                    const text = value === null || value === undefined ? '' : String(value);
                    const next: DataGridGlobalFilterState | null = text === '' ? null : { fields, matchMode, value: text };
                    if (deepEqual(next, state.filters.global)) return;
                    commit({ ...state.filters, global: next }, { global: true });
                },
                setOperator(field, operator) {
                    const meta = asMeta(field);
                    setField(field, { ...meta, operator });
                }
            };

            /** The test of one cell value for the rules of a field, or null when no rule is active. */
            const compileCell = (field: string, filter: DataGridFieldFilter, ctx: DataGridProcessContext, excludeInactive = true): { rules: readonly DataGridFilterConstraint[]; test: (cell: unknown) => boolean } | null => {
                const rules = excludeInactive ? filter.rules.filter(isActiveRule) : filter.rules;
                if (rules.length === 0) return null;
                const dataType = dataTypeOf(field);
                const ruleCtx: DataGridRuleContext = { collation: ctx.collation, dataType, functions, locale: ctx.locale, onError };
                const tests = rules.map((rule) => compileRule(rule, ruleCtx));
                return { rules, test: filter.operator === 'or' ? (cell) => tests.some((test) => test(cell)) : (cell) => tests.every((test) => test(cell)) };
            };

            const compile = (field: string, filter: DataGridFieldFilter, ctx: DataGridProcessContext, excludeInactive = true): ((row: number) => boolean) | null => {
                const cellTest = compileCell(field, filter, ctx, excludeInactive);
                if (!cellTest) return null;
                const read = (row: number): unknown => ctx.source.getValue(row, field);
                const test = cellTest.test;
                return (row) => test(safeRead(read, row, field, onError));
            };

            /** The filter as data a worker can run: null when a function (a custom match mode) is in it. */
            const planOf = (ctx: DataGridProcessContext): DataGridFilterPlan | null => {
                const filters = state.filters;
                const children: DataGridFilterPlan[] = [];
                let unsupported = false;
                const leaf = (field: string, filter: DataGridFieldFilter): DataGridFilterPlan | null => {
                    const cell = compileCell(field, filter, ctx);
                    if (!cell) return null;
                    if (cell.rules.some((rule) => functions.has(rule.matchMode))) unsupported = true;
                    return { dataType: dataTypeOf(field), field, kind: 'cell', operator: filter.operator === 'or' ? 'or' : 'and', rules: cell.rules.map((rule) => ({ matchMode: rule.matchMode, value: rule.value })), test: cell.test };
                };
                for (const field of Object.keys(filters.meta)) {
                    const normalized = normalizeFieldFilter(filters.meta[field], dataTypeOf(field));
                    const node = normalized ? leaf(field, normalized) : null;
                    if (node) children.push(node);
                }
                const queryPlan = (group: DataGridFilterGroup): DataGridFilterPlan | null => {
                    const kids: DataGridFilterPlan[] = [];
                    for (const item of group.conditions) {
                        if (isDataGridFilterGroup(item)) {
                            const node = queryPlan(item);
                            if (node) kids.push(node);
                        } else {
                            const rule = { matchMode: item.matchMode, value: item.value };
                            if (!isActiveRule(rule)) continue;
                            const node = leaf(item.field, { operator: 'and', rules: [rule] });
                            if (node) kids.push(node);
                        }
                    }
                    return kids.length === 0 ? null : group.operator === 'or' ? { children: kids, kind: 'or' as const } : { children: kids, kind: 'and' as const };
                };
                if (filters.query) {
                    const node = queryPlan(filters.query);
                    if (node) children.push(node);
                }
                if (filters.global && filters.global.value !== '') {
                    const global = filters.global;
                    const fields = global.fields ?? engine.options.globalFilterFields ?? ctx.columns.visible();
                    const needle = foldText(global.value, ctx.locale ?? undefined);
                    const match = (text: string): boolean => (global.matchMode === 'startsWith' ? text.startsWith(needle) : text.includes(needle));
                    children.push({ children: fields.map((field) => ({ field, kind: 'text' as const, match, texts: globalTexts(engine, context.cache, ctx, field) })), kind: 'or' });
                }
                return unsupported ? null : { children, kind: 'and' };
            };

            const compileQuery = (group: DataGridFilterGroup, ctx: DataGridProcessContext): ((row: number) => boolean) | null => {
                const children: Array<(row: number) => boolean> = [];
                for (const item of group.conditions) {
                    if (isDataGridFilterGroup(item)) {
                        const test = compileQuery(item, ctx);
                        if (test) children.push(test);
                    } else {
                        const rule = { matchMode: item.matchMode, value: item.value };
                        if (!isActiveRule(rule)) continue;
                        const test = compile(item.field, { operator: 'and', rules: [rule] }, ctx);
                        if (test) children.push(test);
                    }
                }
                if (children.length === 0) return null;
                return group.operator === 'or' ? (row) => children.some((t) => t(row)) : (row) => children.every((t) => t(row));
            };

            const compileGlobal = (global: DataGridGlobalFilterState, ctx: DataGridProcessContext): ((row: number) => boolean) => {
                const fields = global.fields ?? engine.options.globalFilterFields ?? ctx.columns.visible();
                const needle = foldText(global.value, ctx.locale ?? undefined);
                const folded = fields.map((field) => globalTexts(engine, context.cache, ctx, field));
                return (row) => {
                    for (const texts of folded) {
                        const hay = texts(row);
                        for (const text of hay) {
                            if (global.matchMode === 'startsWith' ? text.startsWith(needle) : text.includes(needle)) return true;
                        }
                    }
                    return false;
                };
            };

            const run = (ctx: DataGridProcessContext, input: RowIndex, exclude: string | null, jobKey?: string): { pending?: boolean; tests: number; result: RowIndex | null } => {
                const filters = state.filters;
                const tests: Array<(row: number) => boolean> = [];
                for (const field of Object.keys(filters.meta)) {
                    if (field === exclude) continue;
                    const normalized = normalizeFieldFilter(filters.meta[field], dataTypeOf(field));
                    const test = normalized ? compile(field, normalized, ctx) : null;
                    if (test) tests.push(test);
                }
                if (filters.query) {
                    const test = compileQuery(filters.query, ctx);
                    if (test) tests.push(test);
                }
                if (filters.global && filters.global.value !== '') tests.push(compileGlobal(filters.global, ctx));
                if (tests.length === 0) return { result: null, tests: 0 };
                // Big filters (`dataGridWorker()`): the rows are tested in slices and the rows on screen stay until the job is done.
                if (jobKey !== undefined && ctx.compute) {
                    const weight = filters.global && filters.global.value !== '' ? (filters.global.fields ?? engine.options.globalFilterFields ?? ctx.columns.visible()).length : 1;
                    const every = (row: number): boolean => {
                        for (const test of tests) if (!test(row)) return false;
                        return true;
                    };
                    const job = ctx.compute.filter(ctx, input, every, jobKey, weight, planOf(ctx) ?? undefined);
                    if (job === null) return { pending: true, result: null, tests: tests.length };
                    if (job) return { result: job, tests: tests.length };
                }
                const order = input.order;
                const out = new Uint32Array(input.length);
                let count = 0;
                for (let i = 0; i < input.length; i++) {
                    const row = order[i] as number;
                    let keep = true;
                    for (const test of tests) {
                        if (!test(row)) {
                            keep = false;
                            break;
                        }
                    }
                    stats.rowEvaluations++;
                    if (keep) out[count++] = row;
                }
                stats.walks++;
                return { result: createRowIndex(out, count), tests: tests.length };
            };

            context.defineStage('filter', (ctx) => {
                // Server and infinite data: the server filters, so every row it sent is in the view.
                if (ctx.dataMode !== 'client') return ctx.input;
                const filters = state.filters;
                const key = [
                    ctx.input.version,
                    ctx.dataVersion,
                    ctx.rowsVersion,
                    filters.id,
                    functionsVersion,
                    ctx.locale ?? '',
                    ctx.collation.locale,
                    filters.global && !filters.global.fields && !engine.options.globalFilterFields ? ctx.columns.visible().join(',') : ''
                ].join('/');
                const cache = ctx.cache as { base?: string; key?: string; result?: RowIndex; filtered?: RowIndex | null; rowState?: number };
                if (cache.key === key && cache.result) return cache.result;
                const base = [filters.id, functionsVersion, ctx.locale ?? '', ctx.collation.locale].join('/');
                // Rows changed in place (a transaction): test only those rows and merge them with the rows that kept their answer.
                const delta = cache.filtered && cache.base === base && cache.rowState !== undefined && ctx.input === ctx.identity ? ctx.deltaSince?.(cache.rowState) : undefined;
                if (delta && cache.filtered) {
                    const previous = cache.filtered;
                    const skip = new Uint8Array(ctx.source.rowCount);
                    for (const slot of delta.slots) skip[slot] = 1;
                    let kept = 0;
                    for (let i = 0; i < previous.length; i++) if (!skip[previous.order[i] as number]) kept++;
                    const rest = new Uint32Array(kept);
                    let write = 0;
                    for (let i = 0; i < previous.length; i++) {
                        const row = previous.order[i] as number;
                        if (!skip[row]) rest[write++] = row;
                    }
                    const touched = run(ctx, createRowIndex(delta.slots, delta.slots.length), null).result;
                    const merged = mergeAscending(rest, rest.length, touched ? touched.order : new Uint32Array(0), touched ? touched.length : 0);
                    const patched = createRowIndex(merged, merged.length);
                    cache.key = key;
                    cache.result = patched;
                    cache.filtered = patched;
                    cache.rowState = ctx.rowState ?? 0;
                    return patched;
                }
                reportedCache = new Set();
                const ran = run(ctx, ctx.input, null, key);
                if (ran.pending) return cache.result && cache.result.length <= ctx.input.length ? cache.result : ctx.input;
                const { result } = ran;
                const out = result ?? ctx.input;
                cache.key = key;
                cache.base = base;
                cache.rowState = ctx.rowState ?? 0;
                cache.result = out;
                cache.filtered = result;
                return out;
            });

            INTERNALS.set(api, {
                filteredExcluding: (field) => {
                    const ctx = engine.createProcessContext(engine.getSourceRows());
                    const { result } = run(ctx, ctx.input, field);
                    return result ?? ctx.input;
                }
            });
            return api;
        },
        { contributes: { filterMatchModes: ['custom'] }, modes: ['client', 'server', 'infinite'] }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}

function matchModesFirst(dataType: DataGridDataType): DataGridFilterMatchMode {
    return (matchModesFor(dataType)[0] ?? 'contains') as DataGridFilterMatchMode;
}

function queryIsActive(group: DataGridFilterGroup): boolean {
    return group.conditions.some((item) => (isDataGridFilterGroup(item) ? queryIsActive(item) : isActiveRule({ matchMode: item.matchMode, value: item.value })));
}

function safeRead(read: (row: number) => unknown, row: number, field: string, onError: (message: string, error?: unknown) => void): unknown {
    try {
        return read(row);
    } catch (error) {
        onError(`the value of "${field}" could not be read, so it counts as empty`, error);
        return undefined;
    }
}

/** The folded texts the global filter searches in a cell: what the cell shows and, for numbers and booleans, the raw text. Cached per field. */
function globalTexts(engine: DataGridEngine, cache: Record<string, unknown>, ctx: DataGridProcessContext, field: string): (row: number) => string[] {
    const store = (cache['globalTexts'] ??= new Map<string, { base: string; key: string; rowState: number; texts: string[][] }>()) as Map<string, { base: string; key: string; rowState: number; texts: string[][] }>;
    const key = `${ctx.dataVersion}/${ctx.rowsVersion}/${ctx.fieldVersion(field)}/${ctx.locale ?? ''}/${engine.getFormatterVersion()}`;
    const base = `${ctx.locale ?? ''}/${engine.getFormatterVersion()}`;
    let entry = store.get(field);
    const textsOf = (row: number, type: string): string[] => {
        const parts: string[] = [];
        const shown = ctx.formatted(row, field);
        if (shown) parts.push(foldText(shown, ctx.locale));
        const raw = ctx.source.getValue(row, field);
        if (!isEmptyValue(raw) && (type === 'number' || type === 'bigint' || type === 'boolean')) parts.push(foldText(String(raw), ctx.locale));
        return parts;
    };
    const delta = entry && entry.key !== key && entry.base === base ? ctx.deltaSince?.(entry.rowState) : undefined;
    if (entry && delta) {
        // Rows changed in place: read again only the rows the transaction touched.
        const type = engine.getDataType(field);
        const fresh = delta.fields.has(field) || engine.getColumnDef(field)?.valueGetter !== undefined;
        for (const slot of delta.slots) if (fresh || slot >= entry.texts.length) entry.texts[slot] = textsOf(slot, type);
        entry.key = key;
        entry.rowState = ctx.rowState ?? 0;
    }
    if (!entry || entry.key !== key) {
        const type = engine.getDataType(field);
        const texts: string[][] = new Array(ctx.source.rowCount);
        for (let row = 0; row < texts.length; row++) texts[row] = textsOf(row, type);
        store.set(field, (entry = { base, key, rowState: ctx.rowState ?? 0, texts }));
    }
    const texts = entry.texts;
    return (row) => texts[row] as string[];
}

/** Builds, in advance, the folded texts the global filter searches for some fields, so the first search is not the one that pays. */
export function prepareFilterTexts(engine: DataGridEngine, fields?: readonly string[]): void {
    const ctx = engine.createProcessContext(engine.getSourceRows());
    const cache = engine.getPluginCache('filter');
    if (!cache) return;
    for (const field of fields ?? engine.columns.visible()) globalTexts(engine, cache, ctx, field);
}

/**
 * The distinct values of a column, read by position, as a set filter lists them. With `otherFilters` only the rows the other filters keep
 * are read. Values are sorted by the order of their type; blank values are counted apart and not listed.
 */
export function distinctValues(engine: DataGridEngine, field: string, options: DataGridDistinctOptions = {}): DataGridDistinctValues {
    const api = engine.use('filter');
    const internals = api ? INTERNALS.get(api) : undefined;
    const rows: RowIndex = options.otherFilters && internals ? internals.filteredExcluding(field) : engine.getSourceRows();
    const dataType = engine.getDataType(field);
    const counts = new Map<unknown, { value: unknown; count: number }>();
    let blanks = 0;
    for (let i = 0; i < rows.length; i++) {
        const value = engine.getValueOfRow(rows.order[i] as number, field);
        if (isEmptyValue(value)) {
            blanks++;
            continue;
        }
        const id = value instanceof Date ? `d:${value.getTime()}` : value;
        const entry = counts.get(id);
        if (entry) entry.count++;
        else counts.set(id, { count: 1, value });
    }
    const entries = [...counts.values()];
    const collation = engine.getCollation();
    entries.sort((a, b) => {
        if (dataType === 'number' || dataType === 'bigint' || dataType === 'date' || dataType === 'boolean') {
            const x = dataType === 'date' ? toTime(a.value) : Number(a.value);
            const y = dataType === 'date' ? toTime(b.value) : Number(b.value);
            return x < y ? -1 : x > y ? 1 : 0;
        }
        return collation.compare(String(a.value), String(b.value));
    });
    const texts = entries.map((entry) => engine.formatValue(field, entry.value, 'label'));
    const locale = engine.getLocale();
    const positions = new Map<unknown, number>();
    entries.forEach((entry, index) => positions.set(entry.value instanceof Date ? `d:${entry.value.getTime()}` : entry.value, index));
    return {
        blanks,
        count: (index) => entries[index]?.count ?? 0,
        indexOf: (value) => positions.get(value instanceof Date ? `d:${value.getTime()}` : value) ?? -1,
        length: entries.length,
        rows: rows.length,
        search(text) {
            const needle = foldText(text, locale);
            const hits: number[] = [];
            texts.forEach((t, index) => {
                if (foldText(t, locale).includes(needle)) hits.push(index);
            });
            return hits;
        },
        text: (index) => texts[index] ?? '',
        value: (index) => entries[index]?.value
    };
}

/** `rowFilterPlugin()`: a test of the whole row, applied together with the column filters. */
export function rowFilterPlugin(): DataGridPlugin<undefined, DataGridRowFilterApi> {
    return defineDataGridPlugin<undefined, DataGridRowFilterApi>(
        'rowFilter',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ test: null as DataGridRowFilter | null, id: 0 });
            context.defineStage(
                'filter',
                (ctx) => {
                    const test = state.test;
                    if (!test) return ctx.input;
                    const cache = ctx.cache as { key?: string; result?: RowIndex };
                    const key = `${ctx.input.version}/${ctx.dataVersion}/${state.id}`;
                    if (cache.key === key && cache.result) return cache.result;
                    const out = new Uint32Array(ctx.input.length);
                    let count = 0;
                    for (let i = 0; i < ctx.input.length; i++) {
                        const row = ctx.input.order[i] as number;
                        let keep = false;
                        try {
                            keep = test(ctx.source.getItem(row) as never) === true;
                        } catch (error) {
                            engine.reportProblem('rowFilter', 'the row filter threw, so the row is not shown', error);
                        }
                        if (keep) out[count++] = row;
                    }
                    cache.key = key;
                    cache.result = createRowIndex(out, count);
                    return cache.result;
                },
                { order: 10 }
            );
            return {
                getRowFilter: () => state.test,
                refresh: () => {
                    state.id = state.id + 1;
                },
                setRowFilter: (test) => {
                    if (state.test === test) return;
                    state.test = test;
                    state.id = state.id + 1;
                }
            };
        },
        { modes: ['client'] }
    );
}

/** Reads a value of a row through a path, for callers that filter rows outside the grid with the same rules. */
export const readFilterValue = readPath;
