import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-create-connections-preview-rejection-and-cancellation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Action</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Start a connection</td>
                            <td>Preview only; no model history yet</td>
                        </tr>
                        <tr>
                            <td>Complete on a valid endpoint</td>
                            <td>One committed connector and one Undo step in these managed-store examples</td>
                        </tr>
                        <tr>
                            <td>Invalid direction, compatibility or policy</td>
                            <td>Rejected with diagnostics; no partial connector</td>
                        </tr>
                        <tr>
                            <td>Escape, Cancel preview, tool switch, pointer cancellation or blur</td>
                            <td>Discard unfinished preview; retain the existing model</td>
                        </tr>
                        <tr>
                            <td>Change the path preference during creation</td>
                            <td>Cancel that unfinished preview and use the new preference for the next one</td>
                        </tr>
                        <tr>
                            <td>Reset</td>
                            <td>Dispose the old store and restore the initial model, preference, view and local controls</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The example's bounded status line reports the connector count, current session status and first diagnostic. A successful creation uses generated connector IDs; do not maintain a second connector array in the control component. If an
                application uses controlled store mode or connection approval, it must handle that separate host workflow before a proposal becomes a commit.
            </p>
            <p>Mouse and keyboard are the representative paths in this guide. Touch, pen and assistive-technology behavior require their own device-specific checks.</p>
        </app-docsectiontext>
    `
})
export class CreateConnectionsPreviewRejectionAndCancellationDoc {}
