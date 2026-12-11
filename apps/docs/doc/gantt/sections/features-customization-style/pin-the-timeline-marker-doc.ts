import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-style-pin-the-timeline-marker-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The refit demo binds <i>referenceInstant</i> to its November 16 plan anchor, so each theme shows the marker at 08:00 UTC. Assign a different instant to move the header marker and vertical line. Assign <i>null</i> to restore the
                browser clock.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use an RFC 3339 string with <i>Z</i> or an explicit offset. The time sets the position within the cell. The date label uses the root's locale and display zone. See
                <a [routerLink]="'/gantt/reference/api'" fragment="root-bindings" class="doc-link">Root bindings</a> for normalization and server rendering.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationStylePinTheTimelineMarkerDoc {
    readonly code1: Code = {
        html: `<p-gantt-root class="refit-theme" [value]="plan" projectId="pier-4" [referenceInstant]="reference()" displayZone="UTC">
    <p-gantt-workspace><p-gantt-grid /><p-gantt-timeline /></p-gantt-workspace>
</p-gantt-root>`
    };
    readonly code2: Code = {
        typescript: `import { signal } from '@angular/core';
import type { GanttInstant } from '@openng/optimus-ui/gantt';

readonly reference = signal<GanttInstant | null>('2026-11-16T08:00:00Z');`
    };
}
