import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-llms-overview-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use the documentation index to find the Gantt guides for your task. Share the raw Markdown for those guides when you want a focused answer. Add the API reference for a signature or the source tabs for a complete Angular example.</p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedLlmsOverviewDoc {}
