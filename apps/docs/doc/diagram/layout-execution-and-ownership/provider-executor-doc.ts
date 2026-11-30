import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-layout-execution-and-ownership-provider-executor-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The custom demo exposes the contracts directly, without hiding them behind an application service.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Contract</th>
                            <th>Required behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramLayoutProvider</i></td>
                            <td><i>id</i>, <i>capabilities</i> and <i>create(input)</i>, a generator of progress that returns the result. No store writes and no implicit browser scheduling.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLayoutCapabilities</i></td>
                            <td><i>directions</i>, <i>cycles</i>, <i>disconnected</i>, <i>compounds: rigid-scoped</i>, <i>measuredBodies</i>, <i>portsAndLabels</i>, <i>pinned</i> and <i>incremental</i>. Describe the profile you really support.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLayoutInput</i></td>
                            <td>
                                Version 1, the matching request ID, the model and geometry revisions, the page ID, the options, units with position, footprint and fixed status, edges with endpoints, port order and label extents, an optional
                                containment, and Venn body descriptors.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramLayoutResult</i></td>
                            <td>Version 1, the matching request ID, one finite position for every unit, the diagnostic list and valid unique <i>reversedEdges</i>. Any diagnostic makes the controller reject the result.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLayoutExecutor</i></td>
                            <td>A function from provider, input and progress callback to an object with a <i>result</i> promise and <i>cancel()</i>. Own the scheduling, the delivery and the release of resources.</td>
                        </tr>
                        <tr>
                            <td><i>prepareDiagramLayout(store, session, options, requestId)</i></td>
                            <td>Captures the measured scope input and checks the preparation prerequisites; it may throw. It never commits positions.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLayoutController(store, session, executor)</i></td>
                            <td>The owned controller: <i>start(options, provider)</i>, <i>cancel(message, code)</i>, <i>getSnapshot()</i>, <i>subscribe(listener)</i> and <i>dispose()</i>. A subscription returns its disposer.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The example provider sorts the IDs and places the measured footprints in a single row. It declares only Right, no pins and no incremental support, and it is not a general constraint solver. The controller still rejects moved fixed
                units, nonfinite, incomplete or duplicate positions, ordinary overlaps, invalid edge metadata, containment violations and edits the policy forbids now. A custom result never gains the trusted overlap exception of Venn by choosing a
                public ID or capabilities.
            </p>
            <p>
                The delayed executor forwards the provider progress and clears its timer on cancel, and it also cancels the underlying cooperative execution. Apply the same ownership to any custom worker, stream or transport: settle or cancel owned
                promises, release listeners and stop late delivery from applying.
            </p>
        </app-docsectiontext>
    `
})
export class LayoutExecutionAndOwnershipProviderExecutorDoc {}
