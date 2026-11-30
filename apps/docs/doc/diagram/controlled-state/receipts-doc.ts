import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-controlled-state-receipts-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The default <i>receiptLimit: 4096</i> keeps the 4,096 most recent finalized transaction IDs. Set another positive safe integer for a different capacity. The oldest finalized IDs expire first, and a duplicate read does not renew them.
                A kept ID returns <i>duplicate</i>, while an expired one goes through the normal validation and can apply again. This finite default replaces the older guarantee that held for the whole lifetime of the store.
            </p>
            <p>
                Use a unique ID for every new operation. If retries over your transport must stay idempotent beyond this window, keep a durable application ledger. To get the earlier lifetime behavior, set <i>receiptLimit: 'lifetime'</i> explicitly:
                the receipt memory then grows until the store is disposed.
            </p>
            <p>
                A pending proposal stays protected on its own until it is accepted, rejected, cancelled or superseded. A stale acknowledgement leaves the current proposal pending. Once its finalized receipt expires, an old acknowledgement is stale
                unless a new proposal has reused the ID. The receipt capacity is independent of <i>historyLimit</i>, of the dirty state and of the saved checkpoints. Evaluated no-ops, rejected commands, cancellations, Undo and Redo and successful
                synchronizations share the window, while preflight failures and unchanged synchronization echoes do not use it.
            </p>
        </app-docsectiontext>
    `
})
export class ControlledStateReceiptsDoc {}
