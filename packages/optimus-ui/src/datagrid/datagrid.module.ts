import { NgModule } from '@angular/core';
import { DataGridCellTemplate, DataGridEmptyDef, DataGridErrorDef, DataGridFilterDef, DataGridRowDef, DataGridSortDef, DataGridStatusBarDef } from './datagrid-defs';
import {
    DataGridColumnMenu,
    DataGridColumnMenuDirective,
    DataGridColumnReorder,
    DataGridColumnReorderDirective,
    DataGridColumnReorderIndicatorDown,
    DataGridColumnReorderIndicatorDownDirective,
    DataGridColumnReorderIndicatorUp,
    DataGridColumnReorderIndicatorUpDirective,
    DataGridColumnReorderTarget,
    DataGridColumnReorderTargetDirective,
    DataGridColumnResizeIndicator,
    DataGridColumnResizeIndicatorDirective,
    DataGridColumnResizer,
    DataGridColumnResizerDirective,
    DataGridColumnToggle,
    DataGridColumnToggleDirective,
    DataGridFilter,
    DataGridFilterDirective,
    DataGridPagination,
    DataGridPaginationDirective,
    DataGridSelectionControl,
    DataGridSelectionControlDirective,
    DataGridSort,
    DataGridSortDirective,
    DataGridSortIndicator,
    DataGridSortIndicatorDirective,
    DataGridSortPriority,
    DataGridSortPriorityDirective,
    DataGridStatusBar,
    DataGridStatusBarDirective,
    DataGridToolbar,
    DataGridToolbarDirective
} from './datagrid-features';
import {
    DataGridCell,
    DataGridCellDirective,
    DataGridEmptyCell,
    DataGridEmptyCellDirective,
    DataGridEmptyTbody,
    DataGridEmptyTbodyDirective,
    DataGridError,
    DataGridErrorDirective,
    DataGridFooter,
    DataGridFooterDirective,
    DataGridFooterRow,
    DataGridFooterRowDirective,
    DataGridFrozenBottomTbody,
    DataGridFrozenBottomTbodyDirective,
    DataGridFrozenTbody,
    DataGridFrozenTbodyDirective,
    DataGridHeader,
    DataGridHeaderDirective,
    DataGridLoading,
    DataGridLoadingDirective,
    DataGridRenderZoneDirective,
    DataGridRow,
    DataGridRowDirective,
    DataGridRowOutlet,
    DataGridSpacerDirective,
    DataGridTable,
    DataGridTableContainer,
    DataGridTableContainerDirective,
    DataGridTableDirective,
    DataGridTbody,
    DataGridTbodyDirective,
    DataGridTfoot,
    DataGridTfootCell,
    DataGridTfootCellDirective,
    DataGridTfootDirective,
    DataGridTfootRow,
    DataGridTfootRowDirective,
    DataGridThead,
    DataGridTheadCell,
    DataGridTheadCellDirective,
    DataGridTheadDirective,
    DataGridTheadRow,
    DataGridTheadRowDirective,
    DataGridTheadTitle,
    DataGridTheadTitleDirective
} from './datagrid-parts';
import { DataGridE8Parts, DataGridE8Primitive, DataGridE8UIParts } from './datagrid-e8-parts';
import { DataGridActionParts, DataGridActionPrimitive, DataGridActionUIParts } from './datagrid-action-parts';
import { DataGridNewRows, DataGridNewRowsDirective } from './datagrid-data-parts';
import { DataGridRoot, DataGridRootDirective } from './datagrid-root';
import { DataGridHeaderParts, DataGridHeaderPrimitive } from './datagrid-header-parts';
import { DataGridPanelParts, DataGridPanelPrimitive, DataGridPanelUIParts } from './datagrid-panel-parts';
import { DataGridRowMoveParts, DataGridRowMovePrimitive, DataGridRowMoveUI } from './datagrid-row-parts';
import { DataGridStructureParts, DataGridStructurePrimitive } from './datagrid-structure-parts';
import { DataGridStructureUIParts } from './datagrid-structure-ui';
import { DataGridColumnMenuUI, DataGridFilterInputUI, DataGridPaginatorUI, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridStatusBarUI, DataGridToolbarUI, DataGridUI, DataGridUICellDef } from './datagrid-ui';

/** The defs every form uses: the templates a part reads from its content. */
const DEFS = [DataGridRowDef, DataGridEmptyDef, DataGridErrorDef, DataGridStatusBarDef, DataGridSortDef, DataGridFilterDef, DataGridCellTemplate] as const;

/** Every part of the grid as a tag, as one array for the `imports` of a standalone component. */
export const DataGridParts = [
    DataGridRoot,
    DataGridRow,
    DataGridCell,
    DataGridTbody,
    DataGridFrozenTbody,
    DataGridFrozenBottomTbody,
    DataGridTableContainer,
    DataGridTable,
    DataGridThead,
    DataGridTheadRow,
    DataGridTheadTitle,
    DataGridTheadCell,
    DataGridHeader,
    DataGridFooter,
    DataGridTfoot,
    DataGridTfootRow,
    DataGridTfootCell,
    DataGridFooterRow,
    DataGridEmptyTbody,
    DataGridEmptyCell,
    DataGridLoading,
    DataGridError,
    DataGridNewRows,
    DataGridSort,
    DataGridSortIndicator,
    DataGridSortPriority,
    DataGridSelectionControl,
    DataGridPagination,
    DataGridStatusBar,
    DataGridToolbar,
    DataGridFilter,
    DataGridColumnResizer,
    DataGridColumnReorder,
    DataGridColumnReorderTarget,
    DataGridColumnReorderIndicatorUp,
    DataGridColumnReorderIndicatorDown,
    DataGridColumnResizeIndicator,
    DataGridColumnToggle,
    DataGridColumnMenu,
    ...DataGridStructureParts,
    ...DataGridHeaderParts,
    ...DataGridRowMoveParts,
    ...DataGridPanelParts,
    ...DataGridActionParts,
    ...DataGridE8Parts,
    ...DEFS
] as const;

/** Every part of the grid as an attribute directive for an element of your own, with the directives that draw what the body tag draws itself. */
export const DataGridPrimitive = [
    DataGridRootDirective,
    DataGridRowDirective,
    DataGridCellDirective,
    DataGridRowOutlet,
    DataGridSpacerDirective,
    DataGridRenderZoneDirective,
    DataGridTbodyDirective,
    DataGridFrozenTbodyDirective,
    DataGridFrozenBottomTbodyDirective,
    DataGridTableContainerDirective,
    DataGridTableDirective,
    DataGridTheadDirective,
    DataGridTheadRowDirective,
    DataGridTheadTitleDirective,
    DataGridTheadCellDirective,
    DataGridHeaderDirective,
    DataGridFooterDirective,
    DataGridTfootDirective,
    DataGridTfootRowDirective,
    DataGridTfootCellDirective,
    DataGridFooterRowDirective,
    DataGridEmptyTbodyDirective,
    DataGridEmptyCellDirective,
    DataGridLoadingDirective,
    DataGridErrorDirective,
    DataGridNewRowsDirective,
    DataGridSortDirective,
    DataGridSortIndicatorDirective,
    DataGridSortPriorityDirective,
    DataGridSelectionControlDirective,
    DataGridPaginationDirective,
    DataGridStatusBarDirective,
    DataGridToolbarDirective,
    DataGridFilterDirective,
    DataGridColumnResizerDirective,
    DataGridColumnReorderDirective,
    DataGridColumnReorderTargetDirective,
    DataGridColumnReorderIndicatorUpDirective,
    DataGridColumnReorderIndicatorDownDirective,
    DataGridColumnResizeIndicatorDirective,
    DataGridColumnToggleDirective,
    DataGridColumnMenuDirective,
    ...DataGridStructurePrimitive,
    ...DataGridHeaderPrimitive,
    ...DataGridRowMovePrimitive,
    ...DataGridPanelPrimitive,
    ...DataGridActionPrimitive,
    ...DataGridE8Primitive,
    ...DEFS
] as const;

/** The UI parts of the grid: the controls drawn with the components of this library. */
export const DataGridUIParts = [
    DataGridSortIconsUI,
    DataGridSelectionCheckboxUI,
    DataGridColumnMenuUI,
    DataGridFilterInputUI,
    DataGridPaginatorUI,
    DataGridStatusBarUI,
    DataGridToolbarUI,
    DataGridUI,
    DataGridUICellDef,
    DataGridRowMoveUI,
    ...DataGridPanelUIParts,
    ...DataGridStructureUIParts,
    ...DataGridActionUIParts,
    ...DataGridE8UIParts
] as const;

/** Every part of the grid as a tag, for an NgModule. */
@NgModule({ imports: [...DataGridParts], exports: [...DataGridParts] })
export class DataGridModule {}

/** Every part of the grid as an attribute directive, for an NgModule. */
@NgModule({ imports: [...DataGridPrimitive], exports: [...DataGridPrimitive] })
export class DataGridPrimitiveModule {}

/** The UI parts of the grid for an NgModule. */
@NgModule({ imports: [...DataGridUIParts], exports: [...DataGridUIParts] })
export class DataGridUIModule {}
