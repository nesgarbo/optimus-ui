import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-clipboard-approval-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Paste and duplicate submit the whole prospective graph as one store transaction. The store validates direction, capacity, type, cycle, dangling, containment and model rules together, so the fragment commits completely or not at all,
                and one successful paste is one Undo unit.
            </p>
            <p>
                A store created in controlled mode adds a second decision: the transaction waits as a host proposal until the application accepts or rejects it. A rejection or a cancellation before that point creates nothing, and cancelling or
                disposing the clipboard controller after the submission leaves the proposal with the application. A read-only change does not withdraw a submitted proposal either, so the host must enforce its own policy. The two-stage example on the
                controlled state page shows the proposal protocol.
            </p>
        </app-docsectiontext>
    `
})
export class ClipboardApprovalDoc {}
