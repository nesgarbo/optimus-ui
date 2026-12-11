import type { GanttColumn, GanttReadonly, GanttText } from '@openng/optimus-ui/types/gantt';

/**
 * Frozen default grid columns: Name (240 px, locked), Start, Finish and Duration (160 px). Reuse the entries when adding or reordering columns to keep the automatic header
 * translation; a copy keeps its own literal header.
 */
export const defaultGanttColumns: readonly GanttReadonly<GanttColumn>[] = Object.freeze([
    Object.freeze({ header: 'Name', id: 'name', locked: true, value: Object.freeze({ field: 'name' as const, kind: 'builtin' as const }), width: 240 }),
    Object.freeze({ header: 'Start', id: 'start', value: Object.freeze({ field: 'start' as const, kind: 'builtin' as const }), width: 160 }),
    Object.freeze({ header: 'Finish', id: 'finish', value: Object.freeze({ field: 'finish' as const, kind: 'builtin' as const }), width: 160 }),
    Object.freeze({ header: 'Duration', id: 'duration', value: Object.freeze({ field: 'duration' as const, kind: 'builtin' as const }), width: 160 })
]);

const TRANSLATED: ReadonlyMap<string, keyof GanttText> = new Map([
    ['name', 'name'],
    ['start', 'start'],
    ['finish', 'finish'],
    ['duration', 'duration']
]);

const origins = new WeakMap<object, GanttReadonly<GanttColumn>>();

/** Records that `copy` is a projection of `original` (a width or lock laid over it), so the copy keeps the automatic header translation. */
export function rememberColumnOrigin<T extends GanttReadonly<GanttColumn>>(copy: T, original: GanttReadonly<GanttColumn>): T {
    origins.set(copy, origins.get(original) ?? original);
    return copy;
}

/** The header of a column: a reused default entry takes the translated text, any other column its own `header`. */
export function columnHeader(column: GanttReadonly<GanttColumn>, text: Readonly<GanttText>): string {
    const source = origins.get(column) ?? column;
    const index = defaultGanttColumns.indexOf(source);
    if (index >= 0) {
        const key = TRANSLATED.get(source.id);
        if (key) return text[key] as string;
    }
    return column.header;
}

/** The smallest width of a column. */
export const columnMinWidth = (column: GanttReadonly<GanttColumn>): number => column.minWidth ?? 0;

/** The width of a column: its `width` (default 160), never below `minWidth`. */
export const columnWidth = (column: GanttReadonly<GanttColumn>): number => Math.max(column.width ?? 160, column.minWidth ?? 0);
