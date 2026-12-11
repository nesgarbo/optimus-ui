import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInteractionResizeChangeOneEndpointDoc } from '@/doc/gantt/sections/features-interaction-resize/change-one-endpoint-doc';
import { GanttFeaturesInteractionResizeReadTheResultDoc } from '@/doc/gantt/sections/features-interaction-resize/read-the-result-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Resize tasks - Optimus UI" header="Resize tasks" description="Edit a scheduled start or finish edge and verify the accepted dates." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInteractionResizeDemo {
    docs = [
        { id: 'change-one-endpoint', label: 'Change one endpoint', component: GanttFeaturesInteractionResizeChangeOneEndpointDoc },
        { id: 'read-the-result', label: 'Read the result', component: GanttFeaturesInteractionResizeReadTheResultDoc }
    ];
}
