import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-history-connect-application-controls-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Read <i>canUndo</i> and <i>canRedo</i> from <i>store.getPublication()</i> when you attach the controls. Read them again in the zero-argument <i>store.subscribe</i> callback. From a root, call the corresponding action on
                <i>getActions()</i>. When working directly with a Store, pass a fresh transaction ID to <i>store.undo(&#123; id &#125;)</i> or <i>store.redo(&#123; id &#125;)</i>.
            </p>
            <p>
                Successful Undo and Redo restore the exact authored records and their order under the current Store authority. Each emits a <i>GanttCommit</i> with the authored and scheduled changes at a new revision. A successful new edit after Undo
                discards the Redo branch. A rejected history action leaves both controls in their previous state.
            </p>
            <p>
                A controlled Store uses the same proposal and acknowledgement path for history. The proposal shows the historical target in its <i>replace-document</i> command and the new revision in <i>candidate</i>. Selection and expansion have
                their own lifetime.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingHistoryConnectApplicationControlsDoc {}
