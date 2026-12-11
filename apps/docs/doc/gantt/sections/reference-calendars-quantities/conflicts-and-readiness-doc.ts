import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-calendars-quantities-conflicts-and-readiness-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A complete calculation can still be conflicted. A hard bound, manual date, impossible calendar, or dependency violation remains visible in diagnostics. Ordinary edits require feasibility unless the caller explicitly selects a
                diagnostic-plan policy. A prior accepted schedule survives rejected edits. Partial or unsupported work is never labeled complete.
            </p>
            <p>
                The <a [routerLink]="'/gantt/features/availability/working-calendars'" class="doc-link">working calendar example</a> changes the applicable calendar. The
                <a [routerLink]="'/gantt/features/resources/assignments-and-effort'" class="doc-link">effort example</a> changes duration, work, and units.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceCalendarsQuantitiesConflictsAndReadinessDoc {}
