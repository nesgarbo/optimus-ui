import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-events-data-changes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>When to use it</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>ready</i></td>
                            <td>Observe a complete, current accepted schedule.</td>
                        </tr>
                        <tr>
                            <td><i>sourceError</i></td>
                            <td>Inspect an invalid model, Store, project, or source combination while the last accepted source remains in place.</td>
                        </tr>
                        <tr>
                            <td><i>operationError</i></td>
                            <td>Inspect diagnostics from unsupported settings or rejected operations.</td>
                        </tr>
                        <tr>
                            <td><i>commit</i></td>
                            <td>Read the authored and scheduled deltas for an accepted edit, including Undo and Redo.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Bind <i>(commit)="acceptCommit($event)"</i> or register a Store listener with <i>subscribeCommits</i>. Both receive the same immutable <i>GanttCommit</i> after publication listeners run.</p>
            <p>
                Use <i>transaction.id</i> to match the edit to your submission and <i>publication.context</i> for the accepted authority. Authored and scheduled record entries carry scoped keys and exact before and after values. Order entries carry
                zero-based positions. A null side marks an insertion or removal. Apply record and order entries together when maintaining an ordered projection.
            </p>
            <p>Call <i>getSnapshot()</i> on the root or Store for the complete current plan. A held snapshot keeps its original contents when later edits publish.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceEventsDataChangesDoc {}
