import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInternationalizationLocaleSetDisplayFormattingAndTextDoc } from '@/doc/gantt/sections/features-internationalization-locale/set-display-formatting-and-text-doc';
import { GanttFeaturesInternationalizationLocaleAddAColumnAndSwitchTheApplicationLocaleDoc } from '@/doc/gantt/sections/features-internationalization-locale/add-a-column-and-switch-the-application-locale-doc';
import { GanttFeaturesInternationalizationLocaleOverrideAPhraseDoc } from '@/doc/gantt/sections/features-internationalization-locale/override-a-phrase-doc';
import { GanttFeaturesInternationalizationLocaleExportAScheduleDoc } from '@/doc/gantt/sections/features-internationalization-locale/export-a-schedule-doc';
import { GanttFeaturesInternationalizationLocaleTryTheDemoDoc } from '@/doc/gantt/sections/features-internationalization-locale/try-the-demo-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Locale and interface text - Optimus UI" header="Locale and interface text" description="Localize built-in display formatting and provide labels for your application." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInternationalizationLocaleDemo {
    docs = [
        { id: 'set-display-formatting-and-text', label: 'Set display formatting and text', component: GanttFeaturesInternationalizationLocaleSetDisplayFormattingAndTextDoc },
        { id: 'add-a-column-and-switch-the-application-locale', label: 'Add a column and switch the application locale', component: GanttFeaturesInternationalizationLocaleAddAColumnAndSwitchTheApplicationLocaleDoc },
        { id: 'override-a-phrase', label: 'Override a phrase', component: GanttFeaturesInternationalizationLocaleOverrideAPhraseDoc },
        { id: 'export-a-schedule', label: 'Export a schedule', component: GanttFeaturesInternationalizationLocaleExportAScheduleDoc },
        { id: 'try-the-demo', label: 'Try the demo', component: GanttFeaturesInternationalizationLocaleTryTheDemoDoc }
    ];
}
