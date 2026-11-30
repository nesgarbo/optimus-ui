import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-groups-history-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Structural editing cancels the transient edits that it owns before it commits one atomic transaction. Foreign previews, the current permissions and the policy of the destination can still reject it. A controlled store waits for a
                separate acknowledgement of the host, and a direct write of the host to the store has its own authority and must apply the policy of the application. Undo and Redo use the current permissions of the source and the destination.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Containers paint before the connectors and the ordinary children of each layer, and the clipping and the picking share the same geometry. Use Swimlanes for lane membership and transfer, not a generic reparent of lane records, and
                Controlled State when the host owns the acceptance of proposed changes.
            </p>
        </app-docsectiontext>
    `
})
export class GroupsHistoryDoc {}
