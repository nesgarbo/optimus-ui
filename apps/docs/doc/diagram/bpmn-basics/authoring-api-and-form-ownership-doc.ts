import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-basics-authoring-api-and-form-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The BPMN root exposes the typed authoring API listed below. The inspector parts ship in the library: <i>DiagramBpmnInspectorUI</i> composes <i>DiagramBpmnClassificationUI</i>, <i>DiagramBpmnEventsUI</i>, <i>DiagramBpmnActivityUI</i>,
                <i>DiagramBpmnRoutingUI</i>, <i>DiagramBpmnConnectionsUI</i>, <i>DiagramBpmnCategoriesUI</i>, <i>DiagramBpmnDataDefinitionsUI</i> and <i>DiagramBpmnStatusUI</i>, all built with library controls. Use the headless model to build your
                own form.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>API</th>
                            <th>Purpose</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramBpmnRoot.showDefaultStatus</i></td>
                            <td>Defaults to <i>true</i>. These demos set it to <i>false</i>, render their own action feedback and use the warning report of the inspector.</td>
                        </tr>
                        <tr>
                            <td><i>editor</i>, <i>review</i>, <i>status</i>, <i>busy</i></td>
                            <td>Shared typed editor; model inspection; writable status signal; pending operation state.</td>
                        </tr>
                        <tr>
                            <td><i>run(action)</i>, <i>updateNode(id, data)</i>, <i>updateFlow(id, data)</i></td>
                            <td>Report and settle a typed edit. The node or flow data is the complete desired semantic value, not a partial patch.</td>
                        </tr>
                        <tr>
                            <td><i>connect(id, source, target, data)</i>, <i>reconnect(id, end, nodeId)</i></td>
                            <td>Create or change a flow through the connection controller.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramBpmnInspectorUI.entityId</i></td>
                            <td>Optional explicit record; otherwise the first selected record is used. Page catalogs work without a selection.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramBpmnInspectorModel</i></td>
                            <td>
                                Public headless form model: saved entity, flow or node, drafts, read-only and disabled state, warnings, choices and typed actions. It is exposed through the <i>[pDiagramBpmnInspector]</i> directive
                                (<i>DiagramBpmnInspector</i>) and its <i>[pDiagramBpmnInspectorHost]</i> host (<i>DiagramBpmnInspectorHost</i>).
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>DiagramBpmnEditor(store, session)</i> requires a store with BPMN installed. Its creation, update, connection and specialized operations share the ordinary history, the current permissions, approval and controlled proposals.
                Rejections preserve the whole graph, and completeness warnings describe valid unfinished work. One semantic edit, including the related appearance changes, is one transaction and one history operation.
            </p>
            <p>
                For a reusable palette, <i>createDiagramBpmnPalette(processId)</i> returns the standard profiles; wrap it with <i>createDiagramPaletteCollection</i> and show it with <i>p-diagram-palette-ui</i> and a palette target, as the task
                editing demo does. <i>createDiagramBpmnSymbol</i>, <i>createDiagramBpmnLibrary</i>, <i>diagramBpmnProfiles</i>, <i>bpmnSymbolId</i> and <i>bpmnFlowAppearance</i> provide profile artwork and data when you build custom content. Prefer
                the factories and typed actions so that materialized symbols, labels and markers agree with the semantics.
            </p>
            <p>BPMN here is descriptive. There is no process execution, script evaluation, message delivery or external call resolution. Use the Pools and messages page for collaboration diagrams and the Graph reuse page for copied graphs.</p>
        </app-docsectiontext>
    `
})
export class BpmnBasicsAuthoringApiAndFormOwnershipDoc {}
