import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesTasksTaskbarStylingReadTheDefaultMarksDoc } from '@/doc/gantt/sections/features-tasks-taskbar-styling/read-the-default-marks-doc';
import { GanttFeaturesTasksTaskbarStylingChooseLocalColorsDoc } from '@/doc/gantt/sections/features-tasks-taskbar-styling/choose-local-colors-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Style task bars - Optimus UI" header="Style task bars" description="Recognize task, summary, milestone, progress, and baseline marks on the Timeline." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesTasksTaskbarStylingDemo {
    docs = [
        { id: 'read-the-default-marks', label: 'Read the default marks', component: GanttFeaturesTasksTaskbarStylingReadTheDefaultMarksDoc },
        { id: 'choose-local-colors', label: 'Choose local colors', component: GanttFeaturesTasksTaskbarStylingChooseLocalColorsDoc }
    ];
}
