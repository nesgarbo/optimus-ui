import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInternationalizationTimeLabelsUseTheHeaderRangeDoc } from '@/doc/gantt/sections/features-internationalization-time-labels/use-the-header-range-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Format time labels - Optimus UI" header="Format time labels" description="Read Timeline labels in the current locale and display zone." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInternationalizationTimeLabelsDemo {
    docs = [{ id: 'use-the-header-range', label: 'Use the header range', component: GanttFeaturesInternationalizationTimeLabelsUseTheHeaderRangeDoc }];
}
