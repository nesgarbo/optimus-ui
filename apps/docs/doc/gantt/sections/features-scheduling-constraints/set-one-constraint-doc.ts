import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-scheduling-constraints-set-one-constraint-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A task record holds a single <i>GanttConstraint</i>. Use <i>asap</i> or <i>alap</i> for placement preferences. Use <i>must-start</i> or <i>must-finish</i> for a fixed endpoint. The <i>start-not-before</i>, <i>start-not-after</i>,
                <i>finish-not-before</i>, and <i>finish-not-after</i> kinds carry an instant that limits the appropriate endpoint.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesSchedulingConstraintsSetOneConstraintDoc {
    readonly code1: Code = {
        typescript: `import type { GanttConstraint } from '@openng/optimus-ui/gantt';

const siteOpens: GanttConstraint = { kind: 'start-not-before', at: '2026-11-17T09:00:00Z' };`
    };
}
