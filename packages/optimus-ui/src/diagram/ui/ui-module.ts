import { NgModule } from '@angular/core';
import { DiagramCommandGroupUI, DiagramAidsUI, DiagramConnectionPathUI, DiagramDrawingUI, DiagramToolbarUI, DiagramToolsUI, DiagramViewControlsUI, DiagramZoomControlsUI } from './ui-toolbar';
import { DiagramContextActionsUI, DiagramQuickActionsUI, DiagramSelectionActionsUI, DiagramStatusUI } from './ui-actions';
import { DiagramArrangeUI, DiagramConnectorPropertiesUI, DiagramInspectorUI, DiagramLabelListUI, DiagramLabelPropertiesUI, DiagramLabelUI, DiagramNumberUI, DiagramTransformUI } from './ui-inspector';
import { DiagramOutputActionsUI, DiagramOutputExportSettingsUI, DiagramOutputFormatScopeUI, DiagramOutputHost, DiagramOutputPrintSettingsUI, DiagramOutputStatusUI, DiagramOutputUI } from './ui-output';
import {
    DiagramPaletteEmptyDef,
    DiagramPaletteFeedbackUI,
    DiagramPaletteFiltersUI,
    DiagramPaletteItemDef,
    DiagramPaletteItemsUI,
    DiagramPalettePagerUI,
    DiagramPaletteRoot,
    DiagramPaletteStatusDef,
    DiagramPaletteTarget,
    DiagramPaletteUI
} from './ui-palette';
import { DiagramPersistenceActionsUI, DiagramPersistenceHost, DiagramPersistenceImportUI, DiagramPersistenceStatusUI, DiagramPersistenceUI } from './ui-persistence';
import { DiagramCanvasUI, DiagramEditorUI, DiagramSidebarUI } from './ui-shell';
import { DiagramNodeContentUI } from './ui-node-content';
import { DiagramExplorerFocus, DiagramExplorerUI } from './ui-explorer';
import { DiagramOverviewUI } from './ui-overview';
import { DiagramSwimlanePropertiesUI } from './ui-swimlane';
import { DiagramThumbnail } from './ui-thumbnail';
import { DiagramWorkspaceHost } from './ui-workspace';
import { DiagramLayersUI, DiagramPagesUI, DiagramWorkspaceUI } from './ui-workspace-parts';
import { DiagramPrint, DiagramRasterExport, DiagramSvgExport } from './ui-export';

const PARTS = [
    // Shell
    DiagramEditorUI,
    DiagramSidebarUI,
    DiagramCanvasUI,
    DiagramNodeContentUI,
    DiagramStatusUI,
    // Toolbar and view
    DiagramToolbarUI,
    DiagramToolsUI,
    DiagramConnectionPathUI,
    DiagramDrawingUI,
    DiagramZoomControlsUI,
    DiagramAidsUI,
    DiagramViewControlsUI,
    DiagramCommandGroupUI,
    // Actions
    DiagramSelectionActionsUI,
    DiagramContextActionsUI,
    DiagramQuickActionsUI,
    // Inspector
    DiagramInspectorUI,
    DiagramLabelUI,
    DiagramTransformUI,
    DiagramArrangeUI,
    DiagramConnectorPropertiesUI,
    DiagramLabelListUI,
    DiagramLabelPropertiesUI,
    DiagramNumberUI,
    // Workspace
    DiagramWorkspaceUI,
    DiagramWorkspaceHost,
    DiagramPagesUI,
    DiagramLayersUI,
    // Search and overview
    DiagramExplorerUI,
    DiagramExplorerFocus,
    DiagramOverviewUI,
    DiagramSwimlanePropertiesUI,
    // Palette
    DiagramPaletteUI,
    DiagramPaletteRoot,
    DiagramPaletteTarget,
    DiagramPaletteFiltersUI,
    DiagramPaletteItemsUI,
    DiagramPalettePagerUI,
    DiagramPaletteFeedbackUI,
    DiagramPaletteItemDef,
    DiagramPaletteEmptyDef,
    DiagramPaletteStatusDef,
    DiagramThumbnail,
    // Persistence
    DiagramPersistenceUI,
    DiagramPersistenceHost,
    DiagramPersistenceActionsUI,
    DiagramPersistenceImportUI,
    DiagramPersistenceStatusUI,
    // Output
    DiagramOutputUI,
    DiagramOutputHost,
    DiagramOutputFormatScopeUI,
    DiagramOutputExportSettingsUI,
    DiagramOutputPrintSettingsUI,
    DiagramOutputActionsUI,
    DiagramOutputStatusUI,
    DiagramSvgExport,
    DiagramRasterExport,
    DiagramPrint
] as const;

/**
 * Every editor part of the diagram, for an application that wants the whole set.
 * @group Modules
 */
@NgModule({
    imports: [...PARTS],
    exports: [...PARTS]
})
export class DiagramUIModule {}
