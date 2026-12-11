import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceKeyboardGridAndTimelineNavigationDoc } from '@/doc/gantt/sections/reference-keyboard/grid-and-timeline-navigation-doc';
import { GanttReferenceKeyboardSelectTasksDoc } from '@/doc/gantt/sections/reference-keyboard/select-tasks-doc';
import { GanttReferenceKeyboardInsertDeleteAndMoveRowsDoc } from '@/doc/gantt/sections/reference-keyboard/insert-delete-and-move-rows-doc';
import { GanttReferenceKeyboardMoveOrResizeTaskBarsInTheTimelineDoc } from '@/doc/gantt/sections/reference-keyboard/move-or-resize-task-bars-in-the-timeline-doc';
import { GanttReferenceKeyboardExpandOrCollapseTasksInTheGridDoc } from '@/doc/gantt/sections/reference-keyboard/expand-or-collapse-tasks-in-the-grid-doc';
import { GanttReferenceKeyboardResizeColumnsAndPanesDoc } from '@/doc/gantt/sections/reference-keyboard/resize-columns-and-panes-doc';
import { GanttReferenceKeyboardLastColumnHeaderDoc } from '@/doc/gantt/sections/reference-keyboard/last-column-header-doc';
import { GanttReferenceKeyboardToolbarDoc } from '@/doc/gantt/sections/reference-keyboard/toolbar-doc';
import { GanttReferenceKeyboardUndoAndRedoDoc } from '@/doc/gantt/sections/reference-keyboard/undo-and-redo-doc';
import { GanttReferenceKeyboardNavigateTimelineDependenciesDoc } from '@/doc/gantt/sections/reference-keyboard/navigate-timeline-dependencies-doc';
import { GanttReferenceKeyboardEditorDoc } from '@/doc/gantt/sections/reference-keyboard/editor-doc';
import { GanttReferenceKeyboardTryTheShortcutsDoc } from '@/doc/gantt/sections/reference-keyboard/try-the-shortcuts-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Keyboard reference - Optimus UI" header="Keyboard reference" description="Keys for navigating and editing a Gantt plan and resizing its panes." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceKeyboardDemo {
    docs = [
        { id: 'grid-and-timeline-navigation', label: 'Grid and Timeline navigation', component: GanttReferenceKeyboardGridAndTimelineNavigationDoc },
        { id: 'select-tasks', label: 'Select tasks', component: GanttReferenceKeyboardSelectTasksDoc },
        { id: 'insert-delete-and-move-rows', label: 'Insert, delete, and move rows', component: GanttReferenceKeyboardInsertDeleteAndMoveRowsDoc },
        { id: 'move-or-resize-task-bars-in-the-timeline', label: 'Move or resize task bars in the Timeline', component: GanttReferenceKeyboardMoveOrResizeTaskBarsInTheTimelineDoc },
        { id: 'expand-or-collapse-tasks-in-the-grid', label: 'Expand or collapse tasks in the Grid', component: GanttReferenceKeyboardExpandOrCollapseTasksInTheGridDoc },
        { id: 'resize-columns-and-panes', label: 'Resize columns and panes', component: GanttReferenceKeyboardResizeColumnsAndPanesDoc },
        { id: 'last-column-header', label: 'Last column header', component: GanttReferenceKeyboardLastColumnHeaderDoc },
        { id: 'toolbar', label: 'Toolbar', component: GanttReferenceKeyboardToolbarDoc },
        { id: 'undo-and-redo', label: 'Undo and redo', component: GanttReferenceKeyboardUndoAndRedoDoc },
        { id: 'navigate-timeline-dependencies', label: 'Navigate Timeline dependencies', component: GanttReferenceKeyboardNavigateTimelineDependenciesDoc },
        { id: 'editor-and-links', label: 'Editor', component: GanttReferenceKeyboardEditorDoc },
        { id: 'try-the-shortcuts', label: 'Try the shortcuts', component: GanttReferenceKeyboardTryTheShortcutsDoc }
    ];
}
