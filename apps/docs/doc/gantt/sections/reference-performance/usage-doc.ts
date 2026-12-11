import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-performance-usage-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Scheduling, search, resource load, and project output use the complete accepted graph.</p>
        </app-docsectiontext>
    `
})
export class GanttReferencePerformanceUsageDoc {}
