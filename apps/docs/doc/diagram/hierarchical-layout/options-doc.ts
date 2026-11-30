import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-hierarchical-layout-options-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default and meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>direction</i></td>
                            <td><i>down</i>; <i>up</i>, <i>right</i> and <i>left</i> rotate or reflect the growth along the main axis. Growth to the left is separate from the text direction of the application.</td>
                        </tr>
                        <tr>
                            <td><i>rankGap</i></td>
                            <td>64; the lower bound between ranks. Measured connector labels can raise the effective clearance.</td>
                        </tr>
                        <tr>
                            <td><i>nodeGap</i></td>
                            <td>32; the lower bound between units. Measured labels and footprints can need more room.</td>
                        </tr>
                        <tr>
                            <td><i>componentGap</i></td>
                            <td>96; separates disconnected components, never less than the clearance the units need.</td>
                        </tr>
                        <tr>
                            <td><i>incremental</i></td>
                            <td>Omitted or false; true keeps the current order and placement by the ordering and anchoring rules of the provider. It does not guarantee minimal movement.</td>
                        </tr>
                        <tr>
                            <td><i>pinnedIds</i></td>
                            <td>Omitted or empty; the exact current positions of visible scope units, or of their descendants.</td>
                        </tr>
                        <tr>
                            <td><i>parentId</i></td>
                            <td>Omitted; the direct units of the active page. Set it to a visible expanded container to use its local child frame.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Gap values must be finite and between 0 and 100,000. The default gaps are not fixed pixel distances between every pair of bodies. The order of the ports adds ordering information and labels reserve space, while routing stays a
                separate step.
            </p>
            <p>Use <b>Add return edge</b> and run again. Cycle removal is internal to ranking: the saved Launch to Intake edge keeps that direction, and <i>reversedEdges</i> of a result is metadata about ranking, not a set of connector edits.</p>
            <p>
                Use <b>Pin coincident Intake / Audit</b> and run. This deliberately makes two overlapping fixed bodies with an application transaction. The layout cannot move either pin, so its diagnostic leaves those authored positions intact. Undo
                the fixture edit or restart, remove the conflicting pins and run again. A single ordinary pin can anchor a component, but it does not promise that every other pin is compatible.
            </p>
        </app-docsectiontext>
    `
})
export class HierarchicalLayoutOptionsDoc {}
