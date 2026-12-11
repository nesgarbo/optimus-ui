import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInteractionClipboardCaptureTheSelectedTasksDoc } from '@/doc/gantt/sections/features-interaction-clipboard/capture-the-selected-tasks-doc';
import { GanttFeaturesInteractionClipboardMapAndPreviewTextDoc } from '@/doc/gantt/sections/features-interaction-clipboard/map-and-preview-text-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Copy tasks and preview a paste - Optimus UI" header="Copy tasks and preview a paste" description="Review a typed task fragment or mapped text before applying one transaction." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInteractionClipboardDemo {
    docs = [
        { id: 'capture-the-selected-tasks', label: 'Capture the selected tasks', component: GanttFeaturesInteractionClipboardCaptureTheSelectedTasksDoc },
        { id: 'map-and-preview-text', label: 'Map and preview text', component: GanttFeaturesInteractionClipboardMapAndPreviewTextDoc }
    ];
}
