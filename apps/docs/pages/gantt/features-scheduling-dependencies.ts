import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesSchedulingDependenciesChooseTheRelationshipDoc } from '@/doc/gantt/sections/features-scheduling-dependencies/choose-the-relationship-doc';
import { GanttFeaturesSchedulingDependenciesLinkSelectedTasksDoc } from '@/doc/gantt/sections/features-scheduling-dependencies/link-selected-tasks-doc';
import { GanttFeaturesSchedulingDependenciesReviewALinkBeforeApplyingItDoc } from '@/doc/gantt/sections/features-scheduling-dependencies/review-a-link-before-applying-it-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Dependencies and lag - Optimus UI" header="Dependencies and lag" description="Connect task endpoints and choose the delay or lead between them." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesSchedulingDependenciesDemo {
    docs = [
        { id: 'choose-the-relationship', label: 'Choose the relationship', component: GanttFeaturesSchedulingDependenciesChooseTheRelationshipDoc },
        { id: 'link-selected-tasks', label: 'Link selected tasks', component: GanttFeaturesSchedulingDependenciesLinkSelectedTasksDoc },
        { id: 'review-a-link-before-applying-it', label: 'Review a link before applying it', component: GanttFeaturesSchedulingDependenciesReviewALinkBeforeApplyingItDoc }
    ];
}
