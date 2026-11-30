import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-events-and-commands-store-construction-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>createDiagramStore(input, options)</i> validates the candidate and returns a <i>DiagramResult&lt;DiagramStore&gt;</i>. The defaults are <i>mode: 'managed'</i>, <i>revision: 0</i> and <i>historyLimit: 100</i>.
                <i>historyLimit</i> must be a nonnegative safe integer, and <i>0</i> keeps no undo entries. The optional <i>notationModules</i> are immutable for the lifetime of the store. The finalized transaction IDs are retained in FIFO order,
                4096 by default, or for the lifetime of the store with <i>'lifetime'</i>.
            </p>
            <p>
                <i>beforeTransaction(proposal)</i> cancels a proposal when it returns <i>false</i>, and an exception rejects it. Reentrant writes are rejected. <i>onObserverError(error)</i> receives the failures of observers: an observer cannot undo
                a completed commit.
            </p>
            <p>
                Editing policy is enforced by the editors of the session and by the availability of commands. Direct writes of the host to the store remain the authority of the application. Use the command path of the session when an operation must
                honor the current editor policy.
            </p>
        </app-docsectiontext>
    `
})
export class EventsAndCommandsStoreConstructionDoc {}
