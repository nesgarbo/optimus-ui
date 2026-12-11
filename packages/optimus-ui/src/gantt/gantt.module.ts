import { NgModule } from '@angular/core';
import { GanttCellDef, GanttHeaderDef, GanttTaskbarDef } from './gantt-defs';
import { GanttDiagnostics, GanttDiagnosticsDef } from './gantt-diagnostics';
import { GanttEditor, GanttEditorDef } from './gantt-editor';
import { GanttGrid } from './gantt-grid';
import { GanttHistogram } from './gantt-resource-histogram';
import { GanttResourceDef } from './gantt-resource-def';
import { GanttResourcePanel } from './gantt-resource-panel';
import { GanttRoot } from './gantt-root';
import { GanttTaskGhost, GanttTimelineRow } from './gantt-taskbar';
import { GanttTimeline } from './gantt-timeline';
import { GanttToolbar, GanttToolbarDef } from './gantt-toolbar';
import { GanttTooltipDef, GanttTooltipOutlet } from './gantt-tooltip';
import { GanttWorkspace } from './gantt-workspace';

const PARTS = [
    GanttRoot,
    GanttToolbar,
    GanttToolbarDef,
    GanttWorkspace,
    GanttGrid,
    GanttTimeline,
    GanttTimelineRow,
    GanttTaskGhost,
    GanttCellDef,
    GanttHeaderDef,
    GanttTaskbarDef,
    GanttTooltipDef,
    GanttTooltipOutlet,
    GanttEditor,
    GanttEditorDef,
    GanttDiagnostics,
    GanttDiagnosticsDef,
    GanttResourcePanel,
    GanttResourceDef,
    GanttHistogram
] as const;

/**
 * Every part and definition directive of the Gantt in one import. The copied widgets (`GanttToolbarUI`, `GanttTaskEditorUI`, ...) are in `GanttUIModule`.
 *
 * @group Modules
 */
@NgModule({
    imports: [...PARTS],
    exports: [...PARTS]
})
export class GanttModule {}
