import { NgModule } from '@angular/core';
import { GanttCalendarEditorUI } from './gantt-ui-calendar-editor';
import { GanttConflictUI } from './gantt-ui-conflict';
import { GanttTaskCreateDialogUI } from './gantt-ui-create-task';
import { GanttDependencyEditorUI } from './gantt-ui-dependency-editor';
import { GanttOutputUI } from './gantt-ui-output';
import { GanttResourceEditorUI } from './gantt-ui-resource-editor';
import { GanttDatePickerUI, GanttEditorStylesUI } from './gantt-ui-shared';
import { GanttTaskEditorUI } from './gantt-ui-task-editor';
import { GanttToolbarUI } from './gantt-ui-toolbar';

const WIDGETS = [GanttToolbarUI, GanttTaskEditorUI, GanttDependencyEditorUI, GanttCalendarEditorUI, GanttResourceEditorUI, GanttConflictUI, GanttOutputUI, GanttTaskCreateDialogUI, GanttDatePickerUI, GanttEditorStylesUI] as const;

/**
 * The copied widgets in one import: `GanttToolbarUI`, `GanttTaskEditorUI`, `GanttDependencyEditorUI`, `GanttCalendarEditorUI`, `GanttResourceEditorUI`, `GanttConflictUI` and `GanttOutputUI`.
 *
 * @group Modules
 */
@NgModule({
    imports: [...WIDGETS],
    exports: [...WIDGETS]
})
export class GanttUIModule {}
