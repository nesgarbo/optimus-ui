import {
    DataGridCellEditor,
    DataGridCellEditorContent,
    DataGridCellEditorContentDef,
    DataGridCellEditorContentDirective,
    DataGridCellEditorDirective,
    DataGridCellEditorDisplay,
    DataGridCellEditorDisplayDef,
    DataGridCellEditorDisplayDirective,
    DataGridRowEditor,
    DataGridRowEditorCancel,
    DataGridRowEditorCancelDirective,
    DataGridRowEditorDef,
    DataGridRowEditorDirective,
    DataGridRowEditorInit,
    DataGridRowEditorInitDirective,
    DataGridRowEditorSave,
    DataGridRowEditorSaveDirective
} from './datagrid-edit-parts';
import { DataGridSetFilter, DataGridSetFilterDirective, DataGridSetFilterUI } from './datagrid-setfilter-parts';
import { DataGridExport, DataGridExportDirective } from './datagrid-export-parts';
import { DataGridColumnChooserUI, DataGridContributionsUI, DataGridDensityUI, DataGridExportUI } from './datagrid-toolbar-ui';
import { DataGridContextMenu, DataGridContextMenuContributionDef, DataGridContextMenuDef, DataGridContextMenuDirective } from './datagrid-menu-parts';

/**
 * The parts of editing, export, clipboard, search and menus, as tags. `datagrid.module.ts` spreads these into `DataGridParts`.
 *
 * @module datagrid-action-parts
 */
export const DataGridActionParts = [
    DataGridCellEditor,
    DataGridCellEditorContent,
    DataGridCellEditorDisplay,
    DataGridRowEditor,
    DataGridRowEditorInit,
    DataGridRowEditorSave,
    DataGridRowEditorCancel,
    DataGridExport,
    DataGridSetFilter,
    DataGridContextMenu,
    DataGridContextMenuDef,
    DataGridContextMenuContributionDef,
    DataGridCellEditorContentDef,
    DataGridCellEditorDisplayDef,
    DataGridRowEditorDef
] as const;

/** The same parts as attribute directives, spread into `DataGridPrimitive`. */
export const DataGridActionPrimitive = [
    DataGridCellEditorDirective,
    DataGridCellEditorContentDirective,
    DataGridCellEditorDisplayDirective,
    DataGridRowEditorDirective,
    DataGridRowEditorInitDirective,
    DataGridRowEditorSaveDirective,
    DataGridRowEditorCancelDirective,
    DataGridExportDirective,
    DataGridSetFilterDirective,
    DataGridContextMenuDirective,
    DataGridContextMenuDef,
    DataGridContextMenuContributionDef,
    DataGridCellEditorContentDef,
    DataGridCellEditorDisplayDef,
    DataGridRowEditorDef
] as const;

/** The preset UI parts of editing, export, search and menus, spread into `DataGridUIParts`. */
export const DataGridActionUIParts = [DataGridExportUI, DataGridColumnChooserUI, DataGridDensityUI, DataGridContributionsUI, DataGridSetFilterUI] as const;
