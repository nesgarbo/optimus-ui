import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-troubleshooting-model-and-mutation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Diagnostic or state</th>
                            <th>Likely cause</th>
                            <th>Recovery</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>invalid-schema</i>, <i>unsupported-version</i></td>
                            <td>A wrong model shape or version, or an unsupported field</td>
                            <td>Build the documented schema or apply an explicit application migration.</td>
                        </tr>
                        <tr>
                            <td><i>duplicate-id</i>, <i>invalid-id</i></td>
                            <td>Colliding or invalid authored identities</td>
                            <td>Assign distinct IDs across records, labels and ports, and keep the identity for updates.</td>
                        </tr>
                        <tr>
                            <td><i>invalid-reference</i>, <i>ownership-cycle</i></td>
                            <td>A missing page, layer, parent or endpoint, or cyclic ownership</td>
                            <td>Repair the references atomically or use the structural editor.</td>
                        </tr>
                        <tr>
                            <td><i>invalid-geometry</i></td>
                            <td>Non-finite or invalid dimensions or coordinates</td>
                            <td>Validate the numeric input and respect the local and world units.</td>
                        </tr>
                        <tr>
                            <td><i>resource-limit</i></td>
                            <td>The budget of a codec or format was exceeded</td>
                            <td>Reduce the candidate or choose a supported bounded scope. The record count alone is not sufficient.</td>
                        </tr>
                        <tr>
                            <td><i>busy</i></td>
                            <td>An active editing preview or a controlled proposal</td>
                            <td>Finish, cancel or resolve that lane before you start another conflicting operation.</td>
                        </tr>
                        <tr>
                            <td><i>stale-revision</i>, <i>stale</i></td>
                            <td>The model or its owner changed during the preparation</td>
                            <td>Refresh the active snapshot and prepare a new request.</td>
                        </tr>
                        <tr>
                            <td><i>ownership-mode</i></td>
                            <td>The operation does not match managed or controlled ownership</td>
                            <td>Use the matching proposal and acknowledgement path.</td>
                        </tr>
                        <tr>
                            <td><i>history-unavailable</i></td>
                            <td>There is nothing to undo or redo, or the history no longer matches the model</td>
                            <td>Read <i>store.canUndo</i> and <i>store.canRedo</i> and the availability of the session history.</td>
                        </tr>
                        <tr>
                            <td><i>disposed</i></td>
                            <td>The owner was torn down</td>
                            <td>Bind the operation to the current owner and never reuse a disposed store or controller.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>DiagramDiagnostic</i> uses a JSON Pointer <i>path</i>. Store diagnostics add operation codes. The diagnostics of formats and export have their own severity, fidelity and location fields, so do not treat every <i>code</i> as the
                same enum.
            </p>
        </app-docsectiontext>
    `
})
export class TroubleshootingModelAndMutationDoc {}
