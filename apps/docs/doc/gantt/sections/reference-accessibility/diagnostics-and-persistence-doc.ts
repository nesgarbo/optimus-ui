import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-diagnostics-and-persistence-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A rejected edit retains accepted work. Diagnostics identify the affected task and recovery. Controlled applications preserve draft text across remote rejection and do not move focus after a stale response. Announce a settled cascade
                once rather than announcing every dependent task.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityDiagnosticsAndPersistenceDoc {}
