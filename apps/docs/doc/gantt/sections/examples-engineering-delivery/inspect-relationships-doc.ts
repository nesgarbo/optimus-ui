import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-engineering-delivery-inspect-relationships-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The plan contains finish-to-start, start-to-start, finish-to-finish, and start-to-finish links. Working lag, elapsed lag, and predecessor-duration percentage lag retain their own meaning. Use the dependency editor to inspect those
                records. A diagnostic identifies an infeasible bound rather than silently changing the authored constraint.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesEngineeringDeliveryInspectRelationshipsDoc {}
