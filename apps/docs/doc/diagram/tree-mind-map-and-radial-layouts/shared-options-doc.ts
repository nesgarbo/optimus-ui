import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-tree-mind-map-and-radial-layouts-shared-options-doc',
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
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>direction</i></td>
                            <td>Down by default; all four directions are supported. The demos choose Down or Right explicitly.</td>
                        </tr>
                        <tr>
                            <td><i>rankGap</i>, <i>nodeGap</i>, <i>componentGap</i></td>
                            <td>Defaults 64, 32 and 96; measured clearance can raise the effective gaps. Values are finite, 0 to 100,000.</td>
                        </tr>
                        <tr>
                            <td><i>incremental</i></td>
                            <td>False by default; keeps the provider-specific sibling or cross-axis order and the anchoring of components.</td>
                        </tr>
                        <tr>
                            <td><i>pinnedIds</i></td>
                            <td>Exact current positions. The pins of each component must agree with one rigid translation of its computed arrangement.</td>
                        </tr>
                        <tr>
                            <td><i>branchSides</i></td>
                            <td>Only for the mind map: the directions of the root children; there is no default map.</td>
                        </tr>
                        <tr>
                            <td><i>parentId</i></td>
                            <td>The active page by default; the child scope of an expanded container uses local coordinates. Compounds stay rigid.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Conflicting pins, overlapping anchored components or too little containment fail without partial positions, and the layout never relaxes pins to force a fit. The source caps are 10,000 units and 40,000 edges; graph validation and
                measured packing do not establish a latency guarantee.
            </p>
            <p>
                Each diagram has its own complete fixture and public provider instance, and nothing runs on mount. Run, Cancel and the progress or error text stay visible, and each committed arrangement is one Undo action. Restart cancels the work
                and creates a fresh store; the directive owns the cleanup of the controller and its subscriptions on replacement or destruction.
            </p>
        </app-docsectiontext>
    `
})
export class TreeMindMapAndRadialLayoutsSharedOptionsDoc {}
