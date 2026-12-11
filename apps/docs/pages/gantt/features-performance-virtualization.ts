import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesPerformanceVirtualizationNavigateALargePlanDoc } from '@/doc/gantt/sections/features-performance-virtualization/navigate-a-large-plan-doc';
import { GanttFeaturesPerformanceVirtualizationSetEachRenderingWindowDoc } from '@/doc/gantt/sections/features-performance-virtualization/set-each-rendering-window-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Configure virtualization - Optimus UI" header="Configure virtualization" description="Navigate a complete plan while mounting a bounded grid and timeline." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesPerformanceVirtualizationDemo {
    docs = [
        { id: 'navigate-a-large-plan', label: 'Navigate a large plan', component: GanttFeaturesPerformanceVirtualizationNavigateALargePlanDoc },
        { id: 'set-each-rendering-window', label: 'Set each rendering window', component: GanttFeaturesPerformanceVirtualizationSetEachRenderingWindowDoc }
    ];
}
