import { DataGridFilterUIParts } from './datagrid-filter-parts';
import { DataGridToolPanelParts, DataGridToolPanelPrimitive, DataGridToolPanelUIParts } from './datagrid-tool-panel';
import { DataGridFilterBuilderParts, DataGridFilterBuilderPrimitive, DataGridFilterBuilderUIParts } from './datagrid-filter-builder';
import { DataGridPivotPanelParts, DataGridPivotPanelPrimitive, DataGridPivotPanelUIParts } from './datagrid-pivot-parts';

/**
 * The parts of the pivot panel, tool panel, filter menu, filter builder and column selection, as tags. `datagrid.module.ts` spreads these into `DataGridParts`.
 *
 * @module datagrid-e8-parts
 */
export const DataGridE8Parts = [...DataGridPivotPanelParts, ...DataGridToolPanelParts, ...DataGridFilterBuilderParts] as const;

/** The same parts as attribute directives, spread into `DataGridPrimitive`. */
export const DataGridE8Primitive = [...DataGridPivotPanelPrimitive, ...DataGridToolPanelPrimitive, ...DataGridFilterBuilderPrimitive] as const;

/** The preset UI parts, spread into `DataGridUIParts`. */
export const DataGridE8UIParts = [...DataGridPivotPanelUIParts, ...DataGridFilterUIParts, ...DataGridToolPanelUIParts, ...DataGridFilterBuilderUIParts] as const;
