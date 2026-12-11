import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationDiagnosticsRevealTheAffectedTaskDoc } from '@/doc/gantt/sections/features-customization-diagnostics/reveal-the-affected-task-doc';
import { GanttFeaturesCustomizationDiagnosticsResolveADeadlineWarningFromAReviewQueueDoc } from '@/doc/gantt/sections/features-customization-diagnostics/resolve-a-deadline-warning-from-a-review-queue-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Customize plan diagnostics - Optimus UI" header="Customize plan diagnostics" description="Give schedule warnings a readable label and a way to find the affected task." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationDiagnosticsDemo {
    docs = [
        { id: 'reveal-the-affected-task', label: 'Reveal the affected task', component: GanttFeaturesCustomizationDiagnosticsRevealTheAffectedTaskDoc },
        { id: 'resolve-a-deadline-warning-from-a-review-queue', label: 'Resolve a deadline warning from a review queue', component: GanttFeaturesCustomizationDiagnosticsResolveADeadlineWarningFromAReviewQueueDoc }
    ];
}
