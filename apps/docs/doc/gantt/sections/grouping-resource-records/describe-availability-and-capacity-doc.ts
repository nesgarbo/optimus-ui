import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-grouping-resource-records-describe-availability-and-capacity-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Every <i>kind: 'work'</i> resource requires <i>calendarId</i>, <i>zone</i>, and <i>capacity</i>. Reuse the project's calendar when the crew works the same shifts. Define a separate calendar when its shifts differ.</p>
            <p>
                <i>capacity.defaultUnits</i> sets the usual available units during working time. A crew with two units can cover two simultaneous one-unit assignments. Use nonoverlapping <i>capacity.periods</i> to replace that capacity for specific
                date ranges. An empty array keeps the default throughout the calendar.
            </p>
            <h3 id="schedule-a-crew-on-the-project-calendar">Schedule a crew on the project calendar</h3>
            <p>This plan uses one calendar for the project and crew. The assignment draws one of the crew's two units and contributes to demand reporting.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                See <a [routerLink]="'/gantt/views/resource-workload'" class="doc-link">Resource and assignment views</a> for demand and overload, and <a [routerLink]="'/gantt/reference/compatibility'" class="doc-link">Compatibility</a> for cost
                resources and rate records.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGroupingResourceRecordsDescribeAvailabilityAndCapacityDoc {
    readonly code1: Code = {
        typescript: `import { createGanttModel } from '@openng/optimus-ui/gantt';

const projectId = 'venue';
const calendarId = 'venue-week';
const zone = 'UTC';

const plan = createGanttModel({
    projects: [{ id: projectId, name: 'Venue setup', anchor: '2026-11-23T08:00:00Z', calendarId, zone }],
    calendars: [
        {
            id: calendarId,
            name: 'Venue working week',
            zone,
            week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '16:00:00', endDay: 0 }] }))
        }
    ],
    tasks: [{ id: 'rig', name: 'Rig display frames', duration: { value: 8, unit: 'hour' } }],
    resources: [
        {
            id: 'crew',
            name: 'Installation crew',
            kind: 'work',
            scope: { kind: 'document' },
            calendarId,
            zone,
            capacity: { defaultUnits: '2', periods: [] }
        }
    ],
    assignments: [
        {
            id: 'crew-rig',
            projectId,
            task: { projectId, taskId: 'rig' },
            resource: { scope: 'document', resourceId: 'crew' },
            kind: 'work',
            units: '1',
            contour: { kind: 'flat' },
            participation: 'report-only'
        }
    ]
});

if (!plan.ok) throw new Error(plan.diagnostics.map((item) => item.message).join('\\n'));
const model = plan.value;`
    };
}
