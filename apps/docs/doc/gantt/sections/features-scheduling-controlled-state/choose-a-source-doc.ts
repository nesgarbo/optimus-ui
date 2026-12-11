import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-controlled-state-choose-a-source-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Provide exactly one of <i>value</i> or <i>store</i>, and select an existing <i>projectId</i>. A stable <i>value</i> reference preserves the managed lifetime. A new valid reference reloads the document and resets history. An invalid
                replacement reports a source error while retaining the previous accepted plan.
            </p>
            <p>
                An eligible managed plan starts a Worker in the browser. Bind <i>[useWorker]="false"</i> when you open a model to calculate in process. Changing only <i>useWorker</i> preserves the active Store and history. See
                <a [routerLink]="'/gantt/features/performance/worker'" class="doc-link">Run calculation in a Worker</a>.
            </p>
            <p>
                A supplied Store belongs to the application. Multiple roots may share its accepted document and history while retaining their own selection, focus, projection, and editor sessions. Dispose consumers before the Store. A Store never
                terminates a supplied worker or disposes its executor.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingControlledStateChooseASourceDoc {}
