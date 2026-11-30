import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pert-bracket-and-family-layouts-limits-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Surface</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>bracketDiagramLayout</i>, <i>familyDiagramLayout</i></td>
                            <td>Built-in instances; <i>id</i>, the capabilities and the pull-based <i>create(input)</i> follow the common provider contract.</td>
                        </tr>
                        <tr>
                            <td><i>direction</i></td>
                            <td>Down by default; all four directions, including Left growth.</td>
                        </tr>
                        <tr>
                            <td><i>rankGap</i>, <i>nodeGap</i>, <i>componentGap</i></td>
                            <td>Defaults 64, 32 and 96; measured body and label clearance can raise the effective gaps.</td>
                        </tr>
                        <tr>
                            <td><i>bracket.leafOrder</i></td>
                            <td>Optional complete source order; contiguous match subtrees are required.</td>
                        </tr>
                        <tr>
                            <td><i>family.unions</i></td>
                            <td>Required explicit family relationships; no inferred default.</td>
                        </tr>
                        <tr>
                            <td><i>incremental</i></td>
                            <td>False by default; provider-specific existing cross-axis ordering and component anchoring. It conflicts with explicit bracket seeds.</td>
                        </tr>
                        <tr>
                            <td><i>pinnedIds</i></td>
                            <td>Exact positions; the pins of each component must agree with a rigid translation.</td>
                        </tr>
                        <tr>
                            <td><i>parentId</i></td>
                            <td>Optional child scope of an expanded container; compounds are rigid and the child positions of pools and lanes are excluded.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Conflicting pins, overlapping anchored envelopes or too little containment fail atomically. Fixed containment can reject a packing even when another arrangement could fit. Neither provider optimizes connector paths.</p>
            <p>
                The bracket and family resource caps are 2,000 nodes and 10,000 edges, and PERT keeps the layered cap. These caps limit the accepted input; they promise no response time. Each demo runs only on request, keeps the store stable for Run
                and Undo, and cancels and disposes the old owners when Restart is selected.
            </p>
        </app-docsectiontext>
    `
})
export class PertBracketAndFamilyLayoutsLimitsDoc {}
