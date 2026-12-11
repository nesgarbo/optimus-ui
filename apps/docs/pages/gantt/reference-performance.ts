import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferencePerformanceUsageDoc } from '@/doc/gantt/sections/reference-performance/usage-doc';
import { GanttReferencePerformancePerformanceDoc } from '@/doc/gantt/sections/reference-performance/performance-doc';
import { GanttReferencePerformanceAcceptedTaskUpdatesDoc } from '@/doc/gantt/sections/reference-performance/accepted-task-updates-doc';
import { GanttReferencePerformanceWorkerOwnershipDoc } from '@/doc/gantt/sections/reference-performance/worker-ownership-doc';
import { GanttReferencePerformanceMeasurementBoundariesDoc } from '@/doc/gantt/sections/reference-performance/measurement-boundaries-doc';
import { GanttReferencePerformanceInspectTheRenderingWindowDoc } from '@/doc/gantt/sections/reference-performance/inspect-the-rendering-window-doc';
import { GanttReferencePerformanceRelatedDocsDoc } from '@/doc/gantt/sections/reference-performance/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Performance - Optimus UI" header="Performance" description="Complete-graph calculation, independent rendering windows, worker ownership, and measurement boundaries." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferencePerformanceDemo {
    docs = [
        { id: 'usage', label: 'Usage', component: GanttReferencePerformanceUsageDoc },
        { id: 'complete-data-and-bounded-rendering', label: 'Performance', component: GanttReferencePerformancePerformanceDoc },
        { id: 'accepted-task-updates', label: 'Accepted task updates', component: GanttReferencePerformanceAcceptedTaskUpdatesDoc },
        { id: 'worker-ownership', label: 'Worker ownership', component: GanttReferencePerformanceWorkerOwnershipDoc },
        { id: 'measurement-boundaries', label: 'Measurement boundaries', component: GanttReferencePerformanceMeasurementBoundariesDoc },
        { id: 'inspect-the-rendering-window', label: 'Inspect the rendering window', component: GanttReferencePerformanceInspectTheRenderingWindowDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferencePerformanceRelatedDocsDoc }
    ];
}
