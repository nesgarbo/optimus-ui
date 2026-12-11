import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceInternationalizationRootSettingsDoc } from '@/doc/gantt/sections/reference-internationalization/root-settings-doc';
import { GanttReferenceInternationalizationRuntimeAndExportTextDoc } from '@/doc/gantt/sections/reference-internationalization/runtime-and-export-text-doc';
import { GanttReferenceInternationalizationCompareDisplaySettingsDoc } from '@/doc/gantt/sections/reference-internationalization/compare-display-settings-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Internationalization reference - Optimus UI"
        header="Internationalization reference"
        description="Look up display formatting, runtime text, timeline chronology, and timezone sources."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceInternationalizationDemo {
    docs = [
        { id: 'root-settings', label: 'Root settings', component: GanttReferenceInternationalizationRootSettingsDoc },
        { id: 'runtime-and-export-text', label: 'Runtime and export text', component: GanttReferenceInternationalizationRuntimeAndExportTextDoc },
        { id: 'compare-display-settings', label: 'Compare display settings', component: GanttReferenceInternationalizationCompareDisplaySettingsDoc }
    ];
}
