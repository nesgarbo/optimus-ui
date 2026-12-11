import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesSchedulingConstraintsSetOneConstraintDoc } from '@/doc/gantt/sections/features-scheduling-constraints/set-one-constraint-doc';
import { GanttFeaturesSchedulingConstraintsReviewAConflictDoc } from '@/doc/gantt/sections/features-scheduling-constraints/review-a-conflict-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Constraints and deadlines - Optimus UI" header="Constraints and deadlines" description="Choose one scheduling constraint and distinguish it from a deadline." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesSchedulingConstraintsDemo {
    docs = [
        { id: 'set-one-constraint', label: 'Set one constraint', component: GanttFeaturesSchedulingConstraintsSetOneConstraintDoc },
        { id: 'review-a-conflict', label: 'Review a conflict', component: GanttFeaturesSchedulingConstraintsReviewAConflictDoc }
    ];
}
