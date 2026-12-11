import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInternationalizationRtlMirrorTheInterfaceDoc } from '@/doc/gantt/sections/features-internationalization-rtl/mirror-the-interface-doc';
import { GanttFeaturesInternationalizationRtlChangeTheChronologyDoc } from '@/doc/gantt/sections/features-internationalization-rtl/change-the-chronology-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt RTL and reverse time - Optimus UI" header="RTL and reverse time" description="Control interface direction and Timeline chronology independently." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInternationalizationRtlDemo {
    docs = [
        { id: 'mirror-the-interface', label: 'Mirror the interface', component: GanttFeaturesInternationalizationRtlMirrorTheInterfaceDoc },
        { id: 'change-the-chronology', label: 'Change the chronology', component: GanttFeaturesInternationalizationRtlChangeTheChronologyDoc }
    ];
}
