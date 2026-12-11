import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-architecture-initialize-and-clean-up-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Bind a valid source and <i>projectId</i> before mounting the root. Read the current Store or call root actions after <i>ready</i>. If the source changes, get the actions from the current root session. Listen for <i>commit</i> when
                application code needs the next accepted revision.
            </p>
            <p>
                Angular destroys the root's view session and any Store it created for <i>value</i>. When the app supplies a Store, detach its roots and subscriptions before calling <i>store.dispose()</i>. The app also cleans up any worker it
                supplied. See <a [routerLink]="'/gantt/features/performance/worker'" class="doc-link">Run calculation in a Worker</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureInitializeAndCleanUpDoc {}
