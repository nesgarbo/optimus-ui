import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-history-replay-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Switch on read-only and compare the Undo and Redo buttons. A session checks the permissions again against the records and operations that the replay affects: the current record constraints, the ancestors, the layers and the installed
                notation rules. An edit that was allowed earlier can be refused now. A refused replay leaves both the model and the history in place, so change the applicable policy before you try again.
            </p>
            <p>
                The host batch of the example still uses direct store authority. The read-only setting of a root controls the editor actions and does not veto every host method. For a host approval workflow, see the controlled state page. A newer
                host synchronization clears both history stacks and invalidates pending work. This single-user history does not implement a collaborative Undo.
            </p>
        </app-docsectiontext>
    `
})
export class HistoryReplayDoc {}
