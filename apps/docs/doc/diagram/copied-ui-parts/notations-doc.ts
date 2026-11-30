import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-notations-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Install the notation module in the store, register its symbols, and put the matching root under the Diagram root. Each root renders its content and a status line, which <i>showDefaultStatus</i> turns off when you show the status
                yourself.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Class</th>
                            <th>Selector, exportAs</th>
                            <th>Required ancestor or provider</th>
                            <th>Bindings</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramBpmnRoot</i></td>
                            <td><i>p-diagram-bpmn-root</i> / <i>pDiagramBpmnRoot</i></td>
                            <td>A <i>p-diagram-root</i> and the BPMN store module</td>
                            <td><i>showDefaultStatus</i> <i>boolean</i>, default <i>true</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramUmlRoot</i></td>
                            <td><i>p-diagram-uml-root</i> / <i>pDiagramUmlRoot</i></td>
                            <td>A <i>p-diagram-root</i> and the UML class store module</td>
                            <td><i>showDefaultStatus</i> <i>boolean</i>, default <i>true</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramErRoot</i></td>
                            <td><i>p-diagram-er-root</i> / <i>pDiagramErRoot</i></td>
                            <td>A <i>p-diagram-root</i> and the ER store module</td>
                            <td><i>showDefaultStatus</i> <i>boolean</i>, default <i>true</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramActivityRoot</i></td>
                            <td><i>p-diagram-activity-root</i> / <i>pDiagramActivityRoot</i></td>
                            <td>A <i>p-diagram-root</i> and the Activity store module</td>
                            <td><i>showDefaultStatus</i> <i>boolean</i>, default <i>true</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramSequenceRoot</i></td>
                            <td><i>p-diagram-sequence-root</i> / <i>pDiagramSequenceRoot</i></td>
                            <td>A <i>p-diagram-root</i> and the Sequence store module</td>
                            <td><i>showDefaultStatus</i> <i>boolean</i>, default <i>true</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Each notation has a complete inspector and a standalone host directive, and the inspector sections beneath a host share one inspector model, so reordering or omitting a section keeps the drafts, the active rows and the authoring
                outcomes. Do not provide another model on an individual section. Keep one status part per composition.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Class</th>
                            <th>Selector, exportAs</th>
                            <th>Required ancestor or provider</th>
                            <th>Bindings</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramBpmnInspectorUI</i></td>
                            <td><i>p-diagram-bpmn-inspector-ui</i> / <i>pDiagramBpmnInspectorUI</i></td>
                            <td>A <i>p-diagram-bpmn-root</i></td>
                            <td><i>entityId</i> <i>string | undefined</i>, default <i>undefined</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramBpmnInspectorHost</i></td>
                            <td><i>p-diagram-bpmn-inspector-host</i> / <i>pDiagramBpmnInspectorHost</i></td>
                            <td>A <i>p-diagram-bpmn-root</i></td>
                            <td><i>entityId</i> <i>string | undefined</i>, default <i>undefined</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramUmlInspectorUI</i></td>
                            <td><i>p-diagram-uml-inspector-ui</i> / <i>pDiagramUmlInspectorUI</i></td>
                            <td>A <i>p-diagram-uml-root</i></td>
                            <td><i>entityId</i> <i>string | null</i>, default <i>null</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramUmlInspectorHost</i></td>
                            <td><i>[pDiagramUmlInspectorHost]</i> / <i>pDiagramUmlInspectorHost</i></td>
                            <td>A <i>p-diagram-uml-root</i></td>
                            <td><i>entityId</i> <i>string | null</i>, default <i>null</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramErInspectorUI</i></td>
                            <td><i>p-diagram-er-inspector-ui</i> / <i>pDiagramErInspectorUI</i></td>
                            <td>A <i>p-diagram-er-root</i></td>
                            <td><i>entityId</i> <i>string | null</i>, default <i>null</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramErInspectorHost</i></td>
                            <td><i>[pDiagramErInspectorHost]</i> / <i>pDiagramErInspectorHost</i></td>
                            <td>A <i>p-diagram-er-root</i></td>
                            <td><i>entityId</i> <i>string | null</i>, default <i>null</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramActivityInspectorUI</i></td>
                            <td><i>p-diagram-activity-inspector-ui</i> / <i>pDiagramActivityInspectorUI</i></td>
                            <td>A <i>p-diagram-activity-root</i></td>
                            <td><i>entityId</i> <i>string | null</i>, default <i>null</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramSequenceInspectorUI</i></td>
                            <td><i>p-diagram-sequence-inspector-ui</i> / <i>pDiagramSequenceInspectorUI</i></td>
                            <td>A <i>p-diagram-sequence-root</i></td>
                            <td><i>entityId</i> <i>string | null</i>, default <i>null</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramSequenceInspectorHost</i></td>
                            <td><i>[pDiagramSequenceInspectorHost]</i> / <i>pDiagramSequenceInspectorHost</i></td>
                            <td>A <i>p-diagram-sequence-root</i></td>
                            <td><i>entityId</i> <i>string | null</i>, default <i>null</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Notation</th>
                            <th>Independently exported sections</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>BPMN</td>
                            <td>
                                <i>DiagramBpmnCategoriesUI</i>, <i>DiagramBpmnDataDefinitionsUI</i>, <i>DiagramBpmnClassificationUI</i>, <i>DiagramBpmnEventsUI</i>, <i>DiagramBpmnActivityUI</i>, <i>DiagramBpmnRoutingUI</i>,
                                <i>DiagramBpmnConnectionsUI</i>, <i>DiagramBpmnStatusUI</i>
                            </td>
                        </tr>
                        <tr>
                            <td>UML Class</td>
                            <td><i>DiagramUmlClassifierUI</i>, <i>DiagramUmlMembersUI</i>, <i>DiagramUmlRelationshipUI</i>, <i>DiagramUmlRelationshipEndsUI</i>, <i>DiagramUmlStatusUI</i></td>
                        </tr>
                        <tr>
                            <td>ER</td>
                            <td><i>DiagramErEntityUI</i>, <i>DiagramErFieldsUI</i>, <i>DiagramErRelationshipUI</i>, <i>DiagramErRelationshipEndsUI</i>, <i>DiagramErStatusUI</i></td>
                        </tr>
                        <tr>
                            <td>Activity</td>
                            <td><i>DiagramActivityNodeUI</i>, <i>DiagramActivityConnectionsUI</i>, <i>DiagramActivityNodeProfileUI</i>, <i>DiagramActivityScopeUI</i>, <i>DiagramActivityPinsUI</i>, <i>DiagramActivityStatusUI</i></td>
                        </tr>
                        <tr>
                            <td>Sequence</td>
                            <td><i>DiagramSequenceIdentityUI</i>, <i>DiagramSequenceFragmentUI</i>, <i>DiagramSequenceMessageUI</i>, <i>DiagramSequenceExecutionUI</i>, <i>DiagramSequenceTransferUI</i>, <i>DiagramSequenceStatusUI</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Each section selector is the class name in kebab case, for example <i>p-diagram-er-fields-ui</i>, with the export alias <i>pDiagramErFieldsUI</i>. Sections have no input bindings: the inspector supplies the entity and the shared
                model, and a section renders only when its record type applies. The <i>entityId</i> of the BPMN inspector is <i>undefined</i> when omitted, and that of the other inspectors is <i>null</i>.
            </p>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsNotationsDoc {}
