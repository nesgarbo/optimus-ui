import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesSchedulingControlledStateChooseASourceDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/choose-a-source-doc';
import { GanttFeaturesSchedulingControlledStateOwnSessionStateDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/own-session-state-doc';
import { GanttFeaturesSchedulingControlledStateAcceptAnEditDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/accept-an-edit-doc';
import { GanttFeaturesSchedulingControlledStateWaitForTheHostDecisionDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/wait-for-the-host-decision-doc';
import { GanttFeaturesSchedulingControlledStateSaveCapturedContentDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/save-captured-content-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Controlled view and Store ownership - Optimus UI"
        header="Controlled view and Store ownership"
        description="Choose one accepted document authority and keep revisions, proposals, checkpoints, and teardown coherent."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesSchedulingControlledStateDemo {
    docs = [
        { id: 'choose-a-source', label: 'Choose a source', component: GanttFeaturesSchedulingControlledStateChooseASourceDoc },
        { id: 'own-session-state', label: 'Own session state', component: GanttFeaturesSchedulingControlledStateOwnSessionStateDoc },
        { id: 'accept-an-edit', label: 'Accept an edit', component: GanttFeaturesSchedulingControlledStateAcceptAnEditDoc },
        { id: 'wait-for-the-host-decision', label: 'Wait for the host decision', component: GanttFeaturesSchedulingControlledStateWaitForTheHostDecisionDoc },
        { id: 'save-captured-content', label: 'Save captured content', component: GanttFeaturesSchedulingControlledStateSaveCapturedContentDoc }
    ];
}
