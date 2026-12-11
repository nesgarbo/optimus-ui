import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-scheduling-controlled-state-wait-for-the-host-decision-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                In controlled mode, <i>actions.execute</i>, <i>undo</i>, <i>redo</i>, and <i>createDependency</i> resolve <i>pending</i> until the host decides. Pass that result to <i>actions.settled(result, &#123; signal &#125;)</i> to wait for the
                outcome: <i>committed</i>, <i>rejected</i> with the host's diagnostics, <i>cancelled</i>, or <i>stale</i>. A result that is not pending resolves to itself, so the same code works in managed mode. Aborting the signal resolves
                <i>null</i> and stops waiting without cancelling the transaction. Use <i>store.cancel</i> to cancel it.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesSchedulingControlledStateWaitForTheHostDecisionDoc {
    readonly code1: Code = {
        typescript: `const receipt = await actions.execute([{ kind: 'put', collection: 'tasks', record }]);
const outcome = await actions.settled(receipt, { signal: controller.signal });

if (outcome?.status === 'committed') dialog.close();`
    };
}
