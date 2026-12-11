import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesSchedulingCriticalPathReadACalculatedTaskDoc } from '@/doc/gantt/sections/features-scheduling-critical-path/read-a-calculated-task-doc';
import { GanttFeaturesSchedulingCriticalPathInterpretSlackDoc } from '@/doc/gantt/sections/features-scheduling-critical-path/interpret-slack-doc';
import { GanttFeaturesSchedulingCriticalPathCompareSchedulingDecisionsDoc } from '@/doc/gantt/sections/features-scheduling-critical-path/compare-scheduling-decisions-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Critical path and slack - Optimus UI" header="Critical path and slack" description="Read driving relationships and signed slack from an accepted schedule." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesSchedulingCriticalPathDemo {
    docs = [
        { id: 'read-a-calculated-task', label: 'Read a calculated task', component: GanttFeaturesSchedulingCriticalPathReadACalculatedTaskDoc },
        { id: 'interpret-slack', label: 'Interpret slack', component: GanttFeaturesSchedulingCriticalPathInterpretSlackDoc },
        { id: 'compare-scheduling-decisions', label: 'Compare scheduling decisions', component: GanttFeaturesSchedulingCriticalPathCompareSchedulingDecisionsDoc }
    ];
}
