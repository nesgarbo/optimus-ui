import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-clipboard-state-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Clipboard member</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>capture(ids?)</i></td>
                            <td>
                                Defaults to the current selection. Returns <i>{{ '{' }} ok: true, fragment, text, diagnostics {{ '}' }}</i> or <i>{{ '{' }} ok: false, diagnostics {{ '}' }}</i
                                >. It writes to no transport and edits no model.
                            </td>
                        </tr>
                        <tr>
                            <td><i>pasteText(text, target?)</i></td>
                            <td>Synchronous semantic submission that returns an edit result, which can still await host acceptance. The default target is this session's page and its first visible unlocked layer.</td>
                        </tr>
                        <tr>
                            <td><i>duplicate(ids, offset?)</i></td>
                            <td>Local remapping with no clipboard transport.</td>
                        </tr>
                        <tr>
                            <td><i>configure(transport?)</i></td>
                            <td>Sets the application transport; <i>undefined</i> clears it. The Angular viewport owns its browser adapter.</td>
                        </tr>
                        <tr>
                            <td><i>availability(kind, ids?, requireTransport?)</i></td>
                            <td>Current capability and diagnostics. The IDs default to the selection and the transport requirement defaults to true. Execution checks again.</td>
                        </tr>
                        <tr>
                            <td><i>getSnapshot()</i>, <i>subscribe(listener)</i></td>
                            <td>Readonly state and a subscription disposer.</td>
                        </tr>
                        <tr>
                            <td><i>status</i></td>
                            <td><i>idle</i>, <i>reading</i>, <i>writing</i>, <i>copied</i>, <i>cut</i>, <i>pending</i>, <i>committed</i>, <i>rejected</i>, <i>cancelled</i>, <i>stale</i> or <i>disposed</i>.</td>
                        </tr>
                        <tr>
                            <td><i>diagnostics</i>, <i>result</i></td>
                            <td>Readable diagnostics and the optional underlying edit result.</td>
                        </tr>
                        <tr>
                            <td><i>cancel()</i>, <i>dispose()</i></td>
                            <td>Cancel the local owned work. Roots dispose the controller that their session owns.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                A fragment has <i>format: 'primeui.diagram.fragment'</i>, <i>version: 1</i>, a self-contained native model and <i>selectedIds</i>. The public <i>parseDiagramClipboard(text)</i> validates a text without committing it. The limits are
                8,000,000 text characters, 1,000 nodes and 4,000 connectors, on top of the native depth, value and geometry limits. Unknown versions, malformed or oversized payloads and invalid destinations create no transaction. A clipboard fragment
                never runs renderer code, HTML, scripts, migration callbacks or network requests.
            </p>
            <p>
                Read the controller diagnostics for transport errors and the store result for pending decisions. Unsubscribe your listeners on teardown: the Angular root cleans up its own session. A session you create yourself needs the cleanup order
                of the lifecycle page.
            </p>
            <p><b>Restart example</b> restores the local fixture and clears its history. It does not reset any external service.</p>
        </app-docsectiontext>
    `
})
export class ClipboardStateDoc {}
