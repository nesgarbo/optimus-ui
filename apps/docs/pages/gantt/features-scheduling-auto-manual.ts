import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesSchedulingAutoManualChooseSchedulingAuthorityDoc } from '@/doc/gantt/sections/features-scheduling-auto-manual/choose-scheduling-authority-doc';
import { GanttFeaturesSchedulingAutoManualChooseTheIntentOfADateEditDoc } from '@/doc/gantt/sections/features-scheduling-auto-manual/choose-the-intent-of-a-date-edit-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Automatic and manual scheduling - Optimus UI" header="Automatic and manual scheduling" description="Choose how leaf tasks get dates in a forward or backward project." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesSchedulingAutoManualDemo {
    docs = [
        { id: 'choose-scheduling-authority', label: 'Choose scheduling authority', component: GanttFeaturesSchedulingAutoManualChooseSchedulingAuthorityDoc },
        { id: 'choose-the-intent-of-a-date-edit', label: 'Choose the intent of a date edit', component: GanttFeaturesSchedulingAutoManualChooseTheIntentOfADateEditDoc }
    ];
}
