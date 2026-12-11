import type { GanttColumn, GanttFilter, GanttId, GanttJson, GanttModel, GanttProjection, GanttReadonly, GanttSchedule, GanttTaskRecord, GanttTaskRef, GanttTaskSchedule } from '@openng/optimus-ui/types/gantt';
import type { GanttRow } from './gantt-context';
import { rememberColumnOrigin } from './gantt-columns';
import { columnValue, compareValues, type GanttFormatEnv } from './gantt-format';

/** What the row list is built from. */
export interface GanttRowsInput {
    readonly columns: readonly GanttReadonly<GanttColumn>[];
    readonly env: GanttFormatEnv;
    /** The open summaries; `undefined` opens every summary (the default until the application owns the state). */
    readonly expanded: ReadonlySet<string> | undefined;
    readonly model: GanttReadonly<GanttModel>;
    readonly projectId: string;
    readonly projection: GanttReadonly<GanttProjection>;
    readonly rowHeight: number | ((task: GanttReadonly<GanttTaskRecord>) => number);
    readonly schedule: GanttReadonly<GanttSchedule> | null;
}

/** A stable key of a task reference. */
export const taskKey = (ref: GanttTaskRef): string => `${ref.projectId}\u0000${ref.taskId}`;

/** Whether two task references are the same task. */
export const sameTask = (a: GanttTaskRef | null | undefined, b: GanttTaskRef | null | undefined): boolean => !!a && !!b && a.projectId === b.projectId && a.taskId === b.taskId;

/** The height in px of a task row. A function that returns anything but a positive finite number gets the default 36. */
export function resolveRowHeight(rowHeight: GanttRowsInput['rowHeight'], task: GanttReadonly<GanttTaskRecord>): number {
    const value = typeof rowHeight === 'function' ? rowHeight(task) : rowHeight;
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 36;
}

/** The column the projection `groupBy`, `sort` and `filter` entries name, among the configured columns. */
function columnById(columns: readonly GanttReadonly<GanttColumn>[], id: string): GanttReadonly<GanttColumn> | undefined {
    return columns.find((column) => column.id === id);
}

function matchesFilter(filter: GanttReadonly<GanttFilter>, value: (columnId: string) => GanttJson): boolean {
    switch (filter.kind) {
        case 'and':
            return filter.children.every((child) => matchesFilter(child, value));
        case 'or':
            return filter.children.some((child) => matchesFilter(child, value));
        case 'condition': {
            const actual = value(filter.columnId);
            const expected = filter.value as GanttJson | undefined;
            const empty = actual === null || actual === undefined || actual === '';
            switch (filter.operator) {
                case 'is-empty':
                    return empty;
                case 'eq':
                    return !empty && String(actual) === String(expected);
                case 'neq':
                    return empty || String(actual) !== String(expected);
                case 'contains':
                    return (
                        !empty &&
                        String(actual)
                            .toLowerCase()
                            .includes(String(expected ?? '').toLowerCase())
                    );
                case 'lt':
                    return !empty && compareValues(actual, expected ?? null, 'en') < 0;
                case 'lte':
                    return !empty && compareValues(actual, expected ?? null, 'en') <= 0;
                case 'gt':
                    return !empty && compareValues(actual, expected ?? null, 'en') > 0;
                case 'gte':
                    return !empty && compareValues(actual, expected ?? null, 'en') >= 0;
            }
            return true;
        }
        default:
            return true;
    }
}

/** The columns of the Grid after the projection: its order, hidden flags, widths and locks laid over the root columns. */
export function projectColumns(columns: readonly GanttReadonly<GanttColumn>[], projection: GanttReadonly<GanttProjection>): GanttColumn[] {
    const entries = projection.columns;
    if (entries.length === 0) return columns as GanttColumn[];
    const result: { column: GanttColumn; order: number }[] = [];
    columns.forEach((column, index) => {
        const entry = entries.find((item) => item.id === column.id);
        if (entry?.hidden) return;
        const merged: GanttColumn = entry && (entry.width !== undefined || entry.locked !== undefined) ? rememberColumnOrigin({ ...column } as GanttColumn, column) : (column as GanttColumn);
        if (entry?.width !== undefined) merged.width = Math.max(entry.width, column.minWidth ?? 0);
        if (entry?.locked !== undefined) merged.locked = entry.locked;
        result.push({ column: merged, order: entry ? entry.order : entries.length + index });
    });
    return result.sort((a, b) => a.order - b.order).map((item) => item.column);
}

/**
 * The row list: the tasks of the project as a tree (by `parentId`, siblings by authored `order`), with the projection applied (search, filter, sort, group)
 * and only the rows under open summaries. A search or filter keeps the ancestors of a match. Scheduling still sees every task: this only picks what to show.
 */
export function buildRows(input: GanttRowsInput): { readonly height: number; readonly rows: readonly GanttRow[]; readonly visibleKeys: ReadonlySet<string> } {
    const { model, projectId, projection, schedule, env } = input;
    const tasks = model.tasks.filter((task) => task.projectId === projectId);
    const schedules = new Map<string, GanttReadonly<GanttTaskSchedule>>();
    for (const item of schedule?.tasks ?? []) if (item.task.projectId === projectId) schedules.set(item.task.taskId, item);

    const children = new Map<GanttId | null, GanttReadonly<GanttTaskRecord>[]>();
    const known = new Set(tasks.map((task) => task.id));
    for (const task of tasks) {
        const parent = task.parentId !== null && known.has(task.parentId) ? task.parentId : null;
        const list = children.get(parent);
        if (list) list.push(task);
        else children.set(parent, [task]);
    }
    for (const list of children.values()) list.sort((a, b) => a.order - b.order);

    const values = new Map<string, Map<string, GanttJson>>();
    const valueOf = (task: GanttReadonly<GanttTaskRecord>, columnId: string): GanttJson => {
        let own = values.get(task.id);
        if (!own) {
            own = new Map();
            values.set(task.id, own);
        }
        if (own.has(columnId)) return own.get(columnId) as GanttJson;
        const column = columnById(input.columns, columnId);
        const value = column ? columnValue(column, task, schedules.get(task.id) ?? null, model, env) : null;
        own.set(columnId, value);
        return value;
    };

    const search = projection.search.trim().toLowerCase();
    const filter = projection.filter;
    const filtering = search !== '' || filter !== undefined;
    const matched = new Set<string>();
    if (filtering) {
        const mark = (task: GanttReadonly<GanttTaskRecord>, ancestors: string[]): void => {
            const matches = (search === '' || task.name.toLowerCase().includes(search)) && (!filter || matchesFilter(filter, (columnId) => valueOf(task, columnId)));
            if (matches) {
                matched.add(task.id);
                for (const id of ancestors) matched.add(id);
            }
            for (const child of children.get(task.id) ?? []) mark(child, [...ancestors, task.id]);
        };
        for (const root of children.get(null) ?? []) mark(root, []);
    }

    const sortRules = projection.sort.map((rule) => ({ column: columnById(input.columns, rule.columnId), direction: rule.direction })).filter((rule) => rule.column);
    const groupColumns = projection.groupBy.map((id) => columnById(input.columns, id)).filter((column): column is GanttReadonly<GanttColumn> => !!column);
    const arrange = (list: GanttReadonly<GanttTaskRecord>[]): GanttReadonly<GanttTaskRecord>[] => {
        let result = list;
        if (sortRules.length > 0) {
            result = [...result].sort((a, b) => {
                for (const rule of sortRules) {
                    const compared = compareValues(valueOf(a, rule.column!.id), valueOf(b, rule.column!.id), env.locale);
                    if (compared !== 0) return rule.direction === 'desc' ? -compared : compared;
                }
                return 0;
            });
        }
        if (groupColumns.length > 0) {
            const order = new Map<string, number>();
            const keyOf = (task: GanttReadonly<GanttTaskRecord>): string => groupColumns.map((column) => String(valueOf(task, column.id) ?? '')).join('\u0000');
            for (const task of result) if (!order.has(keyOf(task))) order.set(keyOf(task), order.size);
            result = [...result].sort((a, b) => (order.get(keyOf(a)) ?? 0) - (order.get(keyOf(b)) ?? 0));
        }
        return result;
    };

    const rows: GanttRow[] = [];
    const visibleKeys = new Set<string>();
    let top = 0;
    const walk = (list: GanttReadonly<GanttTaskRecord>[], level: number): void => {
        const shown = (filtering ? list.filter((task) => matched.has(task.id)) : list).slice();
        const ordered = arrange(shown);
        ordered.forEach((task, position) => {
            const kids = children.get(task.id) ?? [];
            const canOpen = task.kind === 'summary' || kids.length > 0;
            const open = canOpen ? (filtering ? true : input.expanded === undefined ? true : input.expanded.has(taskKey({ projectId, taskId: task.id }))) : undefined;
            const height = resolveRowHeight(input.rowHeight, task);
            const ref: GanttTaskRef = { projectId, taskId: task.id };
            rows.push({ expanded: open, height, index: rows.length, level, posInSet: position + 1, ref, schedule: schedules.get(task.id) ?? null, setSize: ordered.length, task, top });
            visibleKeys.add(taskKey(ref));
            top += height;
            if (canOpen && open) walk(kids, level + 1);
        });
    };
    walk(children.get(null) ?? [], 1);
    return { height: top, rows, visibleKeys };
}

/** The index of the first row whose bottom is below `y`, by binary search over the row tops. */
export function rowAt(rows: readonly GanttRow[], y: number): number {
    let low = 0;
    let high = rows.length - 1;
    let found = rows.length;
    while (low <= high) {
        const middle = (low + high) >> 1;
        const row = rows[middle];
        if (row.top + row.height > y) {
            found = middle;
            high = middle - 1;
        } else low = middle + 1;
    }
    return found;
}

/** The rows to mount for a vertical window: those that intersect `[scrollTop, scrollTop + height)`, widened by `overscan` rows. */
export function rowWindow(rows: readonly GanttRow[], scrollTop: number, height: number, overscan: number, enabled: boolean): { readonly end: number; readonly start: number } {
    if (!enabled || rows.length === 0) return { end: rows.length, start: 0 };
    const top = Math.max(0, scrollTop);
    const bottom = top + Math.max(0, height);
    const first = rowAt(rows, top);
    // The row under the bottom edge counts only when it starts above it.
    const last = rowAt(rows, bottom);
    const partial = rows[last] !== undefined && rows[last].top < bottom ? 1 : 0;
    return { end: Math.min(rows.length, last + partial + overscan), start: Math.max(0, first - overscan) };
}
