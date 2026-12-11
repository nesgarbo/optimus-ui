import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-architecture-state-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Provide exactly one source and select an existing <i>projectId</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Binding</th>
                            <th>When to use it</th>
                            <th>Owner</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>[value]="model"</i></td>
                            <td>One root opens and manages a complete model.</td>
                            <td>The root creates and disposes the Store.</td>
                        </tr>
                        <tr>
                            <td><i>[store]="store"</i></td>
                            <td>The app shares the accepted plan between roots or manages transactions and persistence.</td>
                            <td>The app creates and disposes the Store. Each root has its own selection, projection, and editor session.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Observe <i>commit</i> for accepted document edits. A controlled Store can ask the host to accept a proposal before it becomes an authored revision. See
                <a [routerLink]="'/gantt/features/scheduling/controlled-state'" class="doc-link">Controlled view and Store ownership</a> for proposals, rejection, and save checkpoints.
            </p>
            <h3 id="source-updates">Source updates</h3>
            <p>
                Keep the same <i>value</i> reference while the root owns the plan. A new valid reference opens a fresh Store and resets history. An invalid source or project update reports a diagnostic and retains the last valid plan. A supplied
                Store stays application-owned when a root unmounts.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureStateOwnershipDoc {}
