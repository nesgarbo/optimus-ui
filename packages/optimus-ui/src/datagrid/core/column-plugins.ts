/**
 * The engine side of the column plugins: resize (`columnResizePlugin`), reorder (`columnReorderPlugin`) and the columns that hide below a
 * width (`columnVisibilityPlugin`). The drag, the pointer and the keys of the parts live in the UI layer; the arithmetic is here.
 */
import type { DataGridColumn, DataGridColumnReorderApi, DataGridColumnResizeApi, DataGridColumnResizeResult, DataGridColumnVisibilityApi, DataGridPlugin } from '@openng/optimus-ui/types/datagrid';
import { autosizeColumns, DataGridColumnGroups, resizeColumnGroup } from './column-extras';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { clamp, fillText } from './util';

/** The width a column with no `maxWidth` goes to with `End` on its resizer, or its own width when that is larger. */
export const DEFAULT_RESIZE_MAX_WIDTH = 1000;

/** The group of visible fields a field belongs to, or null. */
function groupOf(engine: DataGridEngine, field: string): readonly string[] | null {
    const position = engine.columns.position(field);
    if (!position) return null;
    return position.group === 'start' ? engine.columns.frozenStart() : position.group === 'center' ? engine.columns.center() : engine.columns.frozenEnd();
}

/**
 * `columnResizePlugin()`: sets the width of a column within its limits. In `fit` mode the next column of the same frozen group gives or takes
 * the difference, so the total stays; in `expand` mode only the column changes. Emits `columnResizeEnd`.
 */
export function columnResizePlugin(): DataGridPlugin<undefined, DataGridColumnResizeApi> {
    return defineDataGridPlugin<undefined, DataGridColumnResizeApi>('columnResize', (context) => {
        const engine = context.engine as DataGridEngine;

        const resize = (field: string, width: number): DataGridColumnResizeResult | null => {
            const column = engine.columns.get(field);
            if (!column || column.def.resizable === false || !Number.isFinite(width) || column.hidden) return null;
            const previousWidth = engine.getColumnWidth(field);
            const target = clamp(width, column.minWidth, column.maxWidth);
            let neighbor: DataGridColumn | undefined;
            const group = groupOf(engine, field);
            if (engine.options.columnResizeMode === 'fit' && group) {
                const next = group[group.indexOf(field) + 1];
                neighbor = next === undefined ? undefined : engine.columns.get(next);
            }
            let finalWidth = target;
            let neighborResult: { field: string; width: number } | null = null;
            if (neighbor && neighbor.def.resizable !== false) {
                const neighborBefore = engine.getColumnWidth(neighbor.field);
                const wanted = neighborBefore - (target - previousWidth);
                const neighborWidth = clamp(wanted, neighbor.minWidth, neighbor.maxWidth);
                // The neighbor gives or takes only what its limits allow, and the column grows by what the neighbor gave.
                finalWidth = previousWidth + (neighborBefore - neighborWidth);
                finalWidth = clamp(finalWidth, column.minWidth, column.maxWidth);
                if (neighborWidth !== neighborBefore) neighborResult = { field: neighbor.field, width: neighborWidth };
            }
            if (finalWidth === previousWidth && !neighborResult) return null;
            engine.batch(() => {
                engine.columns.setWidth(field, finalWidth);
                if (neighborResult) engine.columns.setWidth(neighborResult.field, neighborResult.width);
            });
            const result: DataGridColumnResizeResult = {
                columnIndex: engine.columns.visible().indexOf(field),
                delta: finalWidth - previousWidth,
                field,
                neighbor: neighborResult,
                previousWidth,
                width: finalWidth
            };
            engine.events.emit('columnResizeEnd', result);
            return result;
        };

        let autosizePending = false;

        return {
            autosize: (fields, measure, originalEvent) => autosizeColumns(engine, fields, measure, originalEvent),
            enabled: true,
            resize,
            resizeBy: (field, delta) => resize(field, engine.getColumnWidth(field) + delta),
            resizeGroup: (fields, width, originalEvent) => resizeColumnGroup(engine, fields, width, originalEvent),
            runAutosizeOnData(measure) {
                if (!autosizePending) return false;
                autosizePending = false;
                autosizeColumns(engine, undefined, measure);
                return true;
            },
            setAutosizeOnData(on) {
                autosizePending = on;
            },
            resizeToMax(field) {
                const column = engine.columns.get(field);
                if (!column) return null;
                const max = Number.isFinite(column.maxWidth) ? column.maxWidth : Math.max(DEFAULT_RESIZE_MAX_WIDTH, engine.getColumnWidth(field));
                return resize(field, max);
            },
            resizeToMin(field) {
                const column = engine.columns.get(field);
                return column ? resize(field, column.minWidth) : null;
            }
        };
    });
}

/** `columnReorderPlugin()`: moves of columns inside their frozen group. */
export function columnReorderPlugin(): DataGridPlugin<undefined, DataGridColumnReorderApi> {
    return defineDataGridPlugin<undefined, DataGridColumnReorderApi>('columnReorder', (context) => {
        const engine = context.engine as DataGridEngine;

        const announce = (field: string, position: number, label?: string): void => {
            engine.announce(fillText(engine.localeText().columnMoved, { field: label ?? engine.titleOf(field), position }));
        };

        const moveColumns = (fields: readonly string[], toIndex: number, label?: string): boolean => {
            const first = fields[0];
            if (first === undefined) return false;
            const group = groupOf(engine, first);
            if (!group) return false;
            const moving = group.filter((field) => fields.includes(field) && engine.columns.get(field)?.def.reorderable !== false);
            if (moving.length === 0) return false;
            const rest = group.filter((field) => !moving.includes(field));
            const target = clamp(Math.trunc(toIndex), 0, rest.length);
            const next = [...rest.slice(0, target), ...moving, ...rest.slice(target)];
            if (next.every((field, i) => field === group[i])) return false;
            const dragIndex = engine.columns.visible().indexOf(moving[0] as string);
            // The group's slots in the full order are refilled with the new order; hidden columns and the other groups stay where they are.
            const all = [...engine.columns.fields()];
            const slots = all.map((field, i) => (group.includes(field) ? i : -1)).filter((i) => i >= 0);
            slots.forEach((slot, i) => {
                all[slot] = next[i] as string;
            });
            engine.columns.applyOrder(all);
            // Positions count the visible columns of the whole grid, not the ones of the frozen group.
            const dropIndex = engine.columns.visible().indexOf(moving[0] as string);
            engine.events.emit('columnReorder', { dragIndex, dropIndex, field: moving[0] as string, ...(moving.length > 1 ? { fields: moving } : {}) });
            announce(moving[0] as string, dropIndex + 1, label);
            return true;
        };

        let dragToPin = true;

        /** Freezes or unfreezes a column at the edge of its zone. Never pins into a frozen zone that holds no column. */
        const crossBoundary = (field: string, direction: -1 | 1, originalEvent?: Event): boolean => {
            const position = engine.columns.position(field);
            if (!position) return false;
            let to: false | 'start' | 'end' | null = null;
            if (position.group === 'center') {
                if (direction === -1 && position.index === 0 && engine.columns.frozenStart().length > 0) to = 'start';
                else if (direction === 1 && position.index === position.size - 1 && engine.columns.frozenEnd().length > 0) to = 'end';
            } else if (position.group === 'start' && direction === 1 && position.index === position.size - 1) to = false;
            else if (position.group === 'end' && direction === -1 && position.index === 0) to = false;
            if (to === null) return false;
            // It lands at the edge it came across: the end of the start zone, the start of the end zone, the start or the end of the center.
            return place(field, to, originalEvent, to === 'start' ? 'end' : to === 'end' ? 'start' : position.group === 'start' ? 'start' : 'end');
        };

        /** Puts a column into a zone at its edge: `edge` says which edge, `start` of the zone or its `end`. */
        const place = (field: string, zone: false | 'start' | 'end', originalEvent: Event | undefined, edge: 'start' | 'end', index?: number): boolean => {
            const column = engine.columns.get(field);
            const before = engine.columns.position(field);
            if (!column || !before) return false;
            const dragIndex = engine.columns.visible().indexOf(field);
            engine.batch(() => {
                engine.columns.setFrozen(field, zone);
                if (column.def.reorderable === false) return;
                const after = engine.columns.position(field);
                if (!after) return;
                const target = index ?? (edge === 'start' ? 0 : after.size - 1);
                engine.columns.reorder(field, target);
            });
            const dropIndex = Math.max(0, engine.columns.visible().indexOf(field));
            const text = engine.localeText();
            const message = (zone === 'start' ? text.columnMovedFrozenStart : zone === 'end' ? text.columnMovedFrozenEnd : text.columnMovedUnfrozen) ?? text.columnMoved;
            engine.announce(fillText(message, { field: engine.titleOf(field), position: dropIndex + 1 }));
            engine.events.emit('columnReorder', { dragIndex, dropIndex, field, frozen: zone, ...(originalEvent ? { originalEvent } : {}) });
            return true;
        };

        return {
            dropColumn(field, target, originalEvent) {
                const position = engine.columns.position(field);
                const column = engine.columns.get(field);
                if (!position || !column || column.def.reorderable === false) return false;
                if (target.zone === position.group) {
                    const group = groupOf(engine, field);
                    return group ? moveColumns([field], target.index) : false;
                }
                if (!dragToPin) return false;
                return place(field, target.zone === 'center' ? false : target.zone, originalEvent, 'start', Math.max(0, Math.trunc(target.index)));
            },
            enabled: true,
            getDragToPin: () => dragToPin,
            moveColumns,
            moveGroup(fields, toIndex, label) {
                const first = fields[0];
                const zones = new Set(fields.map((f) => engine.columns.position(f)?.group));
                const moved = zones.size === 1 && first !== undefined ? moveColumns(fields, toIndex, label) : false;
                if (!moved) engine.announce(fillText(engine.localeText().columnCannotMove, { field: label ?? (first === undefined ? '' : engine.titleOf(first)) }));
                return moved;
            },
            nudge(field, direction) {
                const group = groupOf(engine, field);
                if (!group || engine.columns.get(field)?.def.reorderable === false) {
                    // A column that cannot reorder still freezes and unfreezes at the edge of its zone.
                    if (group && dragToPin && crossBoundary(field, direction)) return true;
                    return false;
                }
                const index = group.indexOf(field);
                const target = index + direction;
                if (target < 0 || target >= group.length) {
                    if (dragToPin && crossBoundary(field, direction)) return true;
                    engine.announce(fillText(engine.localeText().columnCannotMove, { field: engine.titleOf(field) }));
                    return false;
                }
                return moveColumns([field], target);
            },
            setDragToPin(on) {
                dragToPin = on;
            }
        };
    });
}

/** `columnVisibilityPlugin()`: a column with `hideBelow` hides while the grid is narrower than that many pixels. */
export function columnVisibilityPlugin(): DataGridPlugin<undefined, DataGridColumnVisibilityApi> {
    return defineDataGridPlugin<undefined, DataGridColumnVisibilityApi>('columnVisibility', (context) => {
        const engine = context.engine as DataGridEngine;
        let width: number | null = null;
        context.onUnmounted(() => engine.columns.setHideBelowWidth(null));
        const groups = new DataGridColumnGroups(engine);
        const api: DataGridColumnVisibilityApi = {
            enabled: true,
            getContainerWidth: () => width,
            getGroupSegments: () => groups.segments(),
            isGroupExpanded: (id) => groups.isExpanded(id),
            registerGroup: (group) => groups.register(group),
            setContainerWidth(next) {
                width = next > 0 ? next : null;
                engine.columns.setHideBelowWidth(width);
            },
            setGroupExpanded: (id, expanded) => groups.setExpanded(id, expanded)
        };
        // The width the viewport already has counts from the start, and `hideBelow` follows the width of the grid, not of the page.
        if (engine.viewport.width > 0) api.setContainerWidth(engine.viewport.width);
        const stop = engine.subscribe('viewport', () => {
            const next = engine.viewport.width;
            if ((next > 0 ? next : null) !== width) api.setContainerWidth(next);
        });
        context.onUnmounted(stop);
        return api;
    });
}
