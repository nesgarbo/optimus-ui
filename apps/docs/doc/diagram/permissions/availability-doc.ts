import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-permissions-availability-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Ask the session before you present an action as unavailable, and inspect the result when you run it. Availability is an assessment of the current state; execution stays authoritative if the state changes between the two calls.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The examples keep the attempt buttons enabled so that you can watch the rejection. Production controls can use the returned availability and its reason directly, instead of keeping a second permission engine. A rejected edit leaves
                the committed geometry unchanged. A pending controlled proposal or another preview owner can also block an action, so a disabled handle alone does not tell you the reason.
            </p>
            <p>
                Replace the bound options or the constraints map when the policy changes. The root forwards the current options to its session and cancels an unfinished pointer gesture. Local editing options are not model records and have no Undo
                entry. Undo and Redo are checked against the current policy, so a lock that arrives later can block a replay. Reset in these examples restores the model and the local policy together.
            </p>
        </app-docsectiontext>
    `
})
export class PermissionsAvailabilityDoc {
    code = {
        typescript: `import type { DiagramEditCommand } from '@openng/optimus-ui/types/diagram';

const command: DiagramEditCommand = { kind: 'move', delta: { x: 40, y: 0 } };
const availability = root.session().availability(command, ['card']);
const result = root.session().edit(command, ['card']);
// availability.available and availability.diagnostics explain the current policy.
// result.status and result.diagnostics describe the attempted operation.`
    };
}
