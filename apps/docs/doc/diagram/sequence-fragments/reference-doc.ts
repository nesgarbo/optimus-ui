import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-sequence-fragments-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Operator</th>
                            <th>Supported authoring contract and descriptive meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>alt</td>
                            <td>Ordered alternative operands; at most one operand with the exactly trimmed else guard. Siblings are mutually exclusive scopes for the supported call and lifetime checks.</td>
                        </tr>
                        <tr>
                            <td>opt</td>
                            <td>Exactly one operand describing optional behavior.</td>
                        </tr>
                        <tr>
                            <td>loop</td>
                            <td>Exactly one operand and the required loop: &#123; min, max &#125;; a nonnegative safe-integer minimum and a safe-integer maximum of at least the minimum, or 'unbounded'.</td>
                        </tr>
                        <tr>
                            <td>par</td>
                            <td>Ordered stored operands describing parallel behavior; Diagram does not schedule them.</td>
                        </tr>
                        <tr>
                            <td>seq</td>
                            <td>A weak-sequencing description. A lifeline destroyed in an earlier operand cannot be reused in a later one.</td>
                        </tr>
                        <tr>
                            <td>strict</td>
                            <td>A strict-sequencing description with the same supported earlier-destruction check. It adds no global Interaction clock.</td>
                        </tr>
                        <tr>
                            <td>break</td>
                            <td>Exactly one operand and coverage of every lifeline of its enclosing scope.</td>
                        </tr>
                        <tr>
                            <td>critical</td>
                            <td>A critical-region description; the profile accepts ordered operands without an executable lock.</td>
                        </tr>
                        <tr>
                            <td>neg</td>
                            <td>Exactly one operand describing invalid behavior.</td>
                        </tr>
                        <tr>
                            <td>assert</td>
                            <td>Exactly one operand describing asserted behavior.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>DIAGRAM_SEQUENCE_OPERATORS</i> supplies these ten choices. Every fragment needs at least one operand, and only a loop has loop bounds. The form shows <i>*</i> for an unbounded loop maximum; the saved data uses <i>unbounded</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Data and API</th>
                            <th>Contract and defaults</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>fragment</td>
                            <td>interactionId, the enclosing scopeId, operator, name, explicit distinct covered lifeline IDs (1 to 100), ordered distinct operands IDs (1 to 32) and a finite nonnegative drawing position; loop only for a loop.</td>
                        </tr>
                        <tr>
                            <td>operand</td>
                            <td>Ownership, the reciprocal fragmentId, a guard of up to 256 characters and an explicit finite drawing height from 72 to 100000. The height is not elapsed time.</td>
                        </tr>
                        <tr>
                            <td>Ownership</td>
                            <td>An operand's visual parent is its fragment and its scopeId is the scope that encloses the fragment. The scopeId of its contents is the operand ID. These roles are different and must not be merged.</td>
                        </tr>
                        <tr>
                            <td>Nesting</td>
                            <td>Acyclic and at most 16 levels deep, with matching Interaction, layer and page, parent identity, coverage and drawing clearance.</td>
                        </tr>
                        <tr>
                            <td>createFragment(id, scopeId, operator, covered, position, operands, name = "", loop?)</td>
                            <td>Creates the fragment and its reciprocal operands together. A loop defaults to &#123; min: 0, max: 'unbounded' &#125; on this path.</td>
                        </tr>
                        <tr>
                            <td>updateFragment(id, values)</td>
                            <td>Changes the operator, name, coverage and position, and the desired loop data. Moving the top shifts the owned positions; switching away from loop clears its bounds.</td>
                        </tr>
                        <tr>
                            <td>addOperand(fragmentId, id, guard, height = 160)</td>
                            <td>Adds an ordered operand; the operator cardinality and the drawing space are still validated.</td>
                        </tr>
                        <tr>
                            <td>updateOperand(id, guard, height?)</td>
                            <td>Keeps the height when it is omitted; a changed height shifts the contents of the later operands.</td>
                        </tr>
                        <tr>
                            <td>reorderOperands(fragmentId, ids)</td>
                            <td>Keeps every current operand exactly once in the desired order; the contents shift with their owners.</td>
                        </tr>
                        <tr>
                            <td>transfer(ids, scopeId, delta = 0)</td>
                            <td>
                                An explicit ownership transfer inside one Interaction, with dependency closure over messages, occurrences, executions and nested fragments and an optional drawing offset. A fragment cannot move into its own descendant.
                            </td>
                        </tr>
                        <tr>
                            <td>remove(id)</td>
                            <td>Removing a fragment includes its operands and contents. Move or remove the contents of an operand before removing that operand.</td>
                        </tr>
                        <tr>
                            <td>captureDiagramSequenceFragment(model, fragmentId)</td>
                            <td>Returns a primeui.diagram.fragment clipboard fragment whose selection is a new independent Interaction. It validates the source and the captured projection, and rejects an external call or execution dependency.</td>
                        </tr>
                        <tr>
                            <td>sequenceStructure, sequenceScopeAncestors</td>
                            <td>Resolve the explicit scope layout and ancestry. They never infer a missing semantic identity.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Changing a position alone is not a transfer: the covered lifelines, the semantic scope, the visual parent and the operand bounds must all agree. Reordering operands and changing a height shift the affected nested positions with their
                owners, and the drawing rectangles of sibling fragments cannot overlap. Nested frames, guards, message labels and activation bodies need real drawing space: enlarge the operand instead of ignoring a geometry diagnostic.
            </p>
            <p>
                Every edit goes through the editor of <i>DiagramSequenceRoot.run</i> and shares the current permissions, the connection approval, the controlled settlement and the ordinary history. The root owns <i>busy</i> and <i>status</i>, and a
                pending proposal is not a saved update. Interaction-use frames, state invariants, executable guards and trace evaluation are outside this bounded profile.
            </p>
        </app-docsectiontext>
    `
})
export class SequenceFragmentsReferenceDoc {}
