import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-pipeline-lab-lifecycle-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The state of the example has one owner each.</p>
            <ul class="list-disc pl-6 grid gap-1">
                <li><b>Diagram store</b>: configuration, operator geometry, ports and connections, in one ordinary history.</li>
                <li><b>Diagram session</b>: selection, focus, the active tool and the viewport, local to the session.</li>
                <li><b>Consumer UI</b>: the inspector, the branch and record choice and the quantity draft, as local choices.</li>
                <li><b>Live evaluation</b>: derived by the consumer from the current saved revision, with no model writes.</li>
                <li><b>Finite walkthrough</b>: stage, pause and diagnostics, run by the consumer at a fenced revision, with no model writes.</li>
            </ul>
            <p>
                Every committed edit, including geometry, reset and Undo or Redo, cancels and fences the old walkthrough and recomputes the live output. Rejected edits keep the previous graph. A record choice is kept while it still belongs to its
                branch and otherwise moves to the first record of that branch. Missing inputs clear the current rows and lineage, and the clock cannot publish results of an old revision after an edit.
            </p>
            <p>
                There is no autoplay. A hidden document pauses a running walkthrough and needs an explicit Resume. Destruction removes the visibility listener, unsubscribes from store commits and disposes the clock and the store. One timer advances
                each stage and ends after the last operator. Reduced motion disables the traveling dashes and the inspector reveal and keeps the static route emphasis, counts, previews and every control. A route remount creates a new local fixture.
            </p>
        </app-docsectiontext>
    `
})
export class DataPipelineLabLifecycleDoc {}
