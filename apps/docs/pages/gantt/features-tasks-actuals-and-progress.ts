import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesTasksActualsAndProgressChooseAProgressMeasureDoc } from '@/doc/gantt/sections/features-tasks-actuals-and-progress/choose-a-progress-measure-doc';
import { GanttFeaturesTasksActualsAndProgressCorrectProtectedWorkExplicitlyDoc } from '@/doc/gantt/sections/features-tasks-actuals-and-progress/correct-protected-work-explicitly-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Actuals and progress - Optimus UI" header="Actuals and progress" description="Report completion and protect historical work during schedule edits." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesTasksActualsAndProgressDemo {
    docs = [
        { id: 'choose-a-progress-measure', label: 'Choose a progress measure', component: GanttFeaturesTasksActualsAndProgressChooseAProgressMeasureDoc },
        { id: 'correct-protected-work-explicitly', label: 'Correct protected work explicitly', component: GanttFeaturesTasksActualsAndProgressCorrectProtectedWorkExplicitlyDoc }
    ];
}
