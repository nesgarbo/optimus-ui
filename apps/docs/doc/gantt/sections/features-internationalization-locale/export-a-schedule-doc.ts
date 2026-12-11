import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-internationalization-locale-export-a-schedule-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Capture the mounted root with <i>getActions().captureExportContext()</i> and pass the capture to <i>exportGantt</i> or <i>prepareGanttPrint</i> to use its current schedule columns. You can also supply <i>columns</i> in the output
                options. Detached report headings, legends, page labels, and print titles use English defaults, and <i>GanttText</i> overrides for those keys have no effect there. The output <i>locale</i> controls date formatting and collation.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationLocaleExportAScheduleDoc {}
