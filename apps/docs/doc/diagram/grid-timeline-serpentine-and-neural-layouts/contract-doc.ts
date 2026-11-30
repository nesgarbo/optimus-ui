import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-grid-timeline-serpentine-and-neural-layouts-contract-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option or input</th>
                            <th>Default and limits</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>structured</i></td>
                            <td>Required explicit mode with no inferred default, and complete membership of the visible scope.</td>
                        </tr>
                        <tr>
                            <td><i>direction</i></td>
                            <td>Down by default; all four directions.</td>
                        </tr>
                        <tr>
                            <td><i>nodeGap</i></td>
                            <td>32; measured body, port and label clearance can raise it.</td>
                        </tr>
                        <tr>
                            <td><i>rankGap</i></td>
                            <td>64 for the modes other than the timeline; not supported for the timeline.</td>
                        </tr>
                        <tr>
                            <td><i>pinnedIds</i></td>
                            <td>Empty; pins must agree with one rigid translation of the whole arrangement. Timeline pins must already match the exact time coordinates and may only translate across the cross axis.</td>
                        </tr>
                        <tr>
                            <td><i>parentId</i></td>
                            <td>The page by default; the local scope of an expanded container with rigid compounds.</td>
                        </tr>
                        <tr>
                            <td><i>incremental</i>, <i>componentGap</i></td>
                            <td>True incremental placement and explicit component packing are not supported: the membership owns the arrangement.</td>
                        </tr>
                        <tr>
                            <td>Resource caps</td>
                            <td>2,000 units and 10,000 edges; grid slots, timeline events, traversal IDs and the total of neural units are bounded to 2,000. Neural has at most 2,000 layers.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Options of other families are rejected. Grid, timeline and serpentine allow any saved edge topology, while neural follows its recurrent policy. Measured rotated bodies, annotations, ports and connector-label extents reserve
                conservative space; this does not optimize label routes or the routing of recurrent edges.
            </p>
            <p>
                Conflicting pins and containment fail without changing slots, scale, wrap or layers to force a fit. Dense same-lane timelines can need quadratic track scans, and bounded validation and sorting can still exceed the budget of one
                cooperative callback. The source caps are not performance guarantees.
            </p>
            <p>
                All four demos have complete standalone sources, explicit Run and Cancel, one-step Undo and Restart. Angular disposes the directive and the controller when the owner is replaced or destroyed, and the application disposes its old
                store.
            </p>
        </app-docsectiontext>
    `
})
export class GridTimelineSerpentineAndNeuralLayoutsContractDoc {}
