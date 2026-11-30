import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-layout-execution-and-ownership-run-and-state-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramLayout</i> is a directive on <i>p-diagram-root[diagramLayout]</i>, exported as <i>diagramLayout</i>. Its <b>[diagramLayout]</b> binding is the options object, not a provider: pass the provider instance through
                <i>[provider]</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Directive member</th>
                            <th>Default and contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>diagramLayout</i></td>
                            <td><i>&#123;&#125;</i>; the immutable options captured by each job. Replace your options signal value when a setting changes.</td>
                        </tr>
                        <tr>
                            <td><i>provider</i></td>
                            <td><i>layeredDiagramLayout</i>; an object that implements the provider contract.</td>
                        </tr>
                        <tr>
                            <td><i>executor</i></td>
                            <td><i>executeDiagramLayout</i>; cooperative main-thread execution.</td>
                        </tr>
                        <tr>
                            <td><i>state()</i></td>
                            <td>Starts as <i>idle</i> with no diagnostics; a signal updated from the controller the directive owns.</td>
                        </tr>
                        <tr>
                            <td><i>run()</i></td>
                            <td>Starts explicitly. Returns a promise of the final state, or <i>undefined</i> before the owner effect has run.</td>
                        </tr>
                        <tr>
                            <td><i>cancel()</i></td>
                            <td>Cancels the computation the directive owns; nothing happens without an active job.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>executeDiagramLayout</i> pulls the generator of the provider inside posted callbacks. It checks for cancellation and yields between provider steps. A single long step keeps the host busy until its next yield, so cooperative
                scheduling is not preemption and gives no hard latency guarantee.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>State</th>
                            <th>What to show or do</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>idle</i></td>
                            <td>Ready; no job has started.</td>
                        </tr>
                        <tr>
                            <td><i>running</i></td>
                            <td>Keep Cancel available. The optional <i>progress</i> has a <i>phase</i>, <i>completed</i> and <i>total</i>.</td>
                        </tr>
                        <tr>
                            <td><i>committed</i></td>
                            <td>The positions were accepted in one model transaction. Fit afterwards if that helps.</td>
                        </tr>
                        <tr>
                            <td><i>noop</i></td>
                            <td>A valid result without a changed position; no new Undo entry.</td>
                        </tr>
                        <tr>
                            <td><i>pending</i></td>
                            <td>A controlled store holds the proposal for the host to decide; it is not committed yet.</td>
                        </tr>
                        <tr>
                            <td><i>cancelled</i></td>
                            <td>The owned job ended; the diagnostics tell an explicit cancellation from stale input.</td>
                        </tr>
                        <tr>
                            <td><i>failed</i></td>
                            <td>The input, the provider, the executor or the result validation failed. Show the diagnostic; the graph is untouched.</td>
                        </tr>
                        <tr>
                            <td><i>requestId</i>, <i>diagnostics</i>, <i>transaction</i></td>
                            <td>Optional request and transaction details, and always a diagnostics list. Do not infer success from a resolved promise.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Progress phases are <i>cycles</i>, <i>ranks</i>, <i>crossings</i>, <i>coordinates</i> and <i>forces</i>; a total describes the current phase, not a monotonic percentage of the whole job. The diagnostic codes are <i>unsupported</i>,
                <i>invalid-input</i>, <i>budget</i>, <i>constraint</i>, <i>stale</i>, <i>cancelled</i> and <i>execution</i>. Read the message instead of treating every failure as a memory or performance problem.
            </p>
        </app-docsectiontext>
    `
})
export class LayoutExecutionAndOwnershipRunAndStateDoc {}
