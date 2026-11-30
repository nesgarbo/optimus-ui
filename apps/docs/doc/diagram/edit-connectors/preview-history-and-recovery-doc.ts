import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-edit-connectors-preview-history-and-recovery-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>State or action</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Pointer begin/update</td>
                            <td>Transient preview; saved geometry is unchanged</td>
                        </tr>
                        <tr>
                            <td>Valid release/explicit execution</td>
                            <td>One accepted transaction in these managed-store examples</td>
                        </tr>
                        <tr>
                            <td>Invalid current drop</td>
                            <td>No commit; the last valid preview can remain visible</td>
                        </tr>
                        <tr>
                            <td>Escape, Cancel preview, lost capture or window blur</td>
                            <td>Cancel unfinished input</td>
                        </tr>
                        <tr>
                            <td>Read-only, locks, operation constraints or external path authority</td>
                            <td>Reject with diagnostics; keep the saved record</td>
                        </tr>
                        <tr>
                            <td>Undo</td>
                            <td>Replay the previous accepted edit under current policy</td>
                        </tr>
                        <tr>
                            <td>Reset</td>
                            <td>Replace the example store/session and restore its initial controls and view</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The portable connection editor supplies <i>availability</i>, <i>begin</i>, <i>update</i>, <i>finish</i>, <i>execute</i>, <i>cancel</i>, <i>getSnapshot</i>, <i>subscribe</i>, <i>handles</i> and <i>handleCommand</i>,
                <i>beginHandleEdit</i>, <i>updateHandleEdit</i>, <i>executeHandle</i>, <i>removeHandleCommand</i> and <i>removeHandle</i>. Check current availability for a custom control, then inspect the execution result again. Availability can
                change between checking and committing.
            </p>
        </app-docsectiontext>
    `
})
export class EditConnectorsPreviewHistoryAndRecoveryDoc {}
