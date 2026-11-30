import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-swimlanes-gestures-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The visible lane dividers, the reorder buttons and the transfer handle of selected content use <i>begin</i>, <i>update</i>, <i>finish</i> and <i>cancel</i> of the swimlane editor. The transaction ID returned by <i>begin</i> is the
                ownership token. A preview holds a portable proposed scene and the affected IDs, never a durable model, and one <i>finish</i> applies one history step. The identity and the kind stay pinned; the destination of a transfer may change
                while the transferred IDs stay fixed.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The arrow keys on a lane divider change the size by 5 units, or by 20 with Shift. The reorder buttons move a lane by one position. The sizing and the order of phases use the command controls of the examples. Escape, a lost pointer
                capture, blur, the destruction of the session or stale geometry or policy release the ownership. An invalid intermediate target can lose the preview and recover at a valid one, and an invalid release cancels. A controlled store
                proposes one transaction and waits for the acknowledgement of the host.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>See Groups and containers, Pages and layers, Permissions and the Controlled State guide for the host-owned acceptance of proposals.</p>
        </app-docsectiontext>
    `
})
export class SwimlanesGesturesDoc {}
