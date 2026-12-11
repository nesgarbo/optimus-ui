import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesTasksBaselinesCaptureAndShowABaselineDoc } from '@/doc/gantt/sections/features-tasks-baselines/capture-and-show-a-baseline-doc';
import { GanttFeaturesTasksBaselinesReadVarianceDoc } from '@/doc/gantt/sections/features-tasks-baselines/read-variance-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Baselines and variance - Optimus UI" header="Baselines and variance" description="Save an approved schedule and compare it with the current plan." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesTasksBaselinesDemo {
    docs = [
        { id: 'capture-and-show-a-baseline', label: 'Capture and show a baseline', component: GanttFeaturesTasksBaselinesCaptureAndShowABaselineDoc },
        { id: 'read-variance', label: 'Read variance', component: GanttFeaturesTasksBaselinesReadVarianceDoc }
    ];
}
