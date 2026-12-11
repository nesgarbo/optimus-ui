import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-api-notifications-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Root emits <i>commit</i>, <i>sourceError</i>, <i>operationError</i>, <i>ready</i>, <i>selectionChange</i>, <i>expandedChange</i>, <i>viewChange</i>, and <i>projectionChange</i>. Task activation and pointer notifications use
                <i>taskClick</i>, <i>taskDblclick</i>, <i>taskMouseenter</i>, and <i>taskMouseleave</i>. Gesture notifications use <i>taskDragStart</i>, <i>taskDrag</i>, <i>taskDragStop</i>, <i>taskResizeStart</i>, <i>taskResize</i>, and
                <i>taskResizeStop</i>. Link, date, and resource notifications use <i>linkCreate</i>, <i>linkClick</i>, <i>linkDblclick</i>, <i>dateClick</i>, <i>dateDblclick</i>, and <i>resourceClick</i>.
            </p>
            <p>
                The Store and Angular root deliver the same <i>GanttCommit</i> with publication identities and scoped deltas. Call <i>review.readProposal()</i> inside the synchronous <i>beforeTransaction</i> hook to inspect the tentative plan. The
                hook must return literal <i>true</i> to approve it.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiNotificationsDoc {}
