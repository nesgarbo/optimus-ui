/**
 * The engine side of the plugins that only add interface: `tooltipPlugin()` (the description of a column and the tooltip of a cell) and
 * `revealTruncatedPlugin()` (the whole text of a truncated cell). The parts that draw the layers live in the UI layer.
 */
import type { DataGridPlugin, DataGridRevealTruncatedApi, DataGridTooltipApi } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';

/** `tooltipPlugin()`: the `description` of a column as the tooltip of its header, and the `tooltip` function of a column on its cells. */
export function tooltipPlugin(): DataGridPlugin<undefined, DataGridTooltipApi> {
    return defineDataGridPlugin<undefined, DataGridTooltipApi>('tooltip', (context) => {
        const engine = context.engine as DataGridEngine;
        return {
            enabled: true,
            getCellTooltip(key, field) {
                const def = engine.getColumnDef(field);
                const slot = engine.rowOfKey(key);
                if (!def?.tooltip || slot < 0) return null;
                try {
                    const text = def.tooltip(engine.getItemOfRow(slot), engine.getValueOfRow(slot, field));
                    return typeof text === 'string' && text !== '' ? text : null;
                } catch (error) {
                    engine.reportProblem('tooltip', `the tooltip function of "${field}" threw, so the cell has no tooltip`, error);
                    return null;
                }
            },
            getColumnDescription(field) {
                const text = engine.getColumnDef(field)?.description;
                return typeof text === 'string' && text !== '' ? text : null;
            }
        };
    });
}

/** `revealTruncatedPlugin()`: the whole text of a cell, which the UI shows over the cell when the text is truncated. */
export function revealTruncatedPlugin(): DataGridPlugin<undefined, DataGridRevealTruncatedApi> {
    return defineDataGridPlugin<undefined, DataGridRevealTruncatedApi>('revealTruncated', (context) => {
        const engine = context.engine as DataGridEngine;
        return {
            enabled: true,
            getFullText(key, field) {
                const slot = engine.rowOfKey(key);
                return slot < 0 ? '' : engine.getFormattedOfRow(slot, field);
            }
        };
    });
}

/** What a UI measures on a cell to know whether its text is cut off. */
export interface DataGridTruncationMeasure {
    readonly clientHeight: number;
    readonly clientWidth: number;
    readonly scrollHeight: number;
    readonly scrollWidth: number;
}

/**
 * Whether a cell cuts its text off: the text is wider than the cell (a line that ends in an ellipsis) or taller (a wrapped text with a line
 * clamp). A fraction of a pixel of rounding does not count.
 */
export function isTextTruncated(measure: DataGridTruncationMeasure, tolerance = 1): boolean {
    return measure.scrollWidth - measure.clientWidth > tolerance || measure.scrollHeight - measure.clientHeight > tolerance;
}

/** The class the layer that shows the whole text of a truncated cell carries. */
export const REVEAL_TRUNCATED_CLASS = 'p-data-grid-overflow-reveal';
