import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesSchedulingHistoryUndoAnAcceptedEditDoc } from '@/doc/gantt/sections/features-scheduling-history/undo-an-accepted-edit-doc';
import { GanttFeaturesSchedulingHistoryUseTheKeyboardDoc } from '@/doc/gantt/sections/features-scheduling-history/use-the-keyboard-doc';
import { GanttFeaturesSchedulingHistoryConnectApplicationControlsDoc } from '@/doc/gantt/sections/features-scheduling-history/connect-application-controls-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Undo and redo - Optimus UI" header="Undo and redo" description="Restore authored plan changes through Store history." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesSchedulingHistoryDemo {
    docs = [
        { id: 'undo-an-accepted-edit', label: 'Undo an accepted edit', component: GanttFeaturesSchedulingHistoryUndoAnAcceptedEditDoc },
        { id: 'use-the-keyboard', label: 'Use the keyboard', component: GanttFeaturesSchedulingHistoryUseTheKeyboardDoc },
        { id: 'connect-application-controls', label: 'Connect application controls', component: GanttFeaturesSchedulingHistoryConnectApplicationControlsDoc }
    ];
}
