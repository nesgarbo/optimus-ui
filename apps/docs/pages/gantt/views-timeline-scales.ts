import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttViewsTimelineScalesSetTheScaleAndWidthDoc } from '@/doc/gantt/sections/views-timeline-scales/set-the-scale-and-width-doc';
import { GanttViewsTimelineScalesFindATaskOutsideTheVisibleTimeWindowDoc } from '@/doc/gantt/sections/views-timeline-scales/find-a-task-outside-the-visible-time-window-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Timeline scales - Optimus UI" header="Timeline scales" description="Set the interval and cell width of the horizontal project timeline." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttViewsTimelineScalesDemo {
    docs = [
        { id: 'set-the-scale-and-width', label: 'Set the scale and width', component: GanttViewsTimelineScalesSetTheScaleAndWidthDoc },
        { id: 'find-a-task-outside-the-visible-time-window', label: 'Find a task outside the visible time window', component: GanttViewsTimelineScalesFindATaskOutsideTheVisibleTimeWindowDoc }
    ];
}
