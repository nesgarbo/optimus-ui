import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-activity-basics-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The data and the editor of the profile.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Data / API</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramActivityPage</i></td>
                            <td><i>kind</i> is activity, plus <i>name</i>; <i>createDiagramActivityPage(id, name)</i> returns the page with its version-1 envelope.</td>
                        </tr>
                        <tr>
                            <td>Every node and flow</td>
                            <td><i>activityId</i> is the owning page ID; <i>scopeId</i> is that page or a structured activity node of it.</td>
                        </tr>
                        <tr>
                            <td>Action</td>
                            <td><i>kind</i> action, <i>name</i> and the ordered <i>pins</i>, up to 64 distinct pin node IDs.</td>
                        </tr>
                        <tr>
                            <td>Pin</td>
                            <td>
                                <i>name</i>, <i>ownerActionId</i>, <i>direction</i>, <i>portId</i>; <i>innerPortId</i> only on a structured owner; optional <i>datatype</i>, <i>state</i>, <i>connectionType</i> and <i>capacity</i>. A pin is a 16-unit
                                square attached to its owner.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramActivityFlow</i></td>
                            <td><i>kind</i> controlFlow or objectFlow, ownership, optional <i>name</i> and <i>guard</i>; <i>decisionInput: true</i> only on a supplemental object flow into a decision.</td>
                        </tr>
                        <tr>
                            <td>Factories</td>
                            <td><i>createDiagramActivityNode(data, placement)</i> and <i>createDiagramActivityFlow(id, pageId, layerId, source, target, data)</i> build records without committing them.</td>
                        </tr>
                        <tr>
                            <td>Inspection</td>
                            <td><i>activityEnvelope</i>, <i>readDiagramActivity</i>, <i>validDiagramActivity</i>, <i>validateDiagramActivity</i>, <i>validateActivityProfiles</i>, <i>diagramActivityWarnings</i>: errors and warnings stay separate.</td>
                        </tr>
                        <tr>
                            <td>Presentation</td>
                            <td>
                                <i>activityNodeText</i>, <i>activityNamePosition</i>, <i>activityPinPort</i>, <i>activityPinPorts</i>, <i>activityFlowText</i>, <i>activityFlowAppearance</i>, <i>activitySymbolId</i>, <i>activityHasPins</i>,
                                <i>activityInterior</i>, <i>DIAGRAM_ACTIVITY_NODE_KINDS</i>.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramActivityEditor</i></td>
                            <td>
                                <i>create(data, placement)</i>, <i>update(id, data)</i>, <i>addPin(ownerId, id, name, direction)</i>, <i>removePin(id)</i>, <i>connect</i>, <i>updateFlow(id, data, endpoints?)</i>. Values are complete desired profiles,
                                not patches. The constructor needs the Activity module in the store.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramActivityRoot</i></td>
                            <td><i>editor</i>, <i>warnings</i>, writable <i>status</i>, <i>busy</i> and <i>run</i>; <i>showDefaultStatus</i> defaults to true.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramActivityInspectorModel</i></td>
                            <td>
                                Explicit <i>entityId</i>, selected data, choices, <i>readOnly</i>, <i>disabled</i>, <i>feedback</i>, <i>warningCount</i>; actions <i>rename</i>, <i>objectText</i>, <i>pinPolicy</i>, <i>convert</i>, <i>addPin</i>,
                                <i>removePin</i>, <i>move</i>, <i>applyFlow</i>; <i>binding</i> reports the actual ends and <i>canConvert</i> gates the supported conversions.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                IDs start with a letter or digit and use letters, digits and <i>_ . : -</i>, up to 128 characters. Names are at most 128 characters, datatype, state and guard text at most 256. Omit unset optional properties. Unknown keys, unsupported
                versions and unresolved active payloads are rejected. Ordered anchors on one side need at least 18 units between each other and from the corners, so enlarge the owner when adding pins. A node description cannot rebind the owner or
                ports of an existing pin.
            </p>
            <p>
                Typed edits, connection approval, controlled proposals and Undo and Redo follow the current editing permissions. Incomplete authoring may commit with warnings; a rejection leaves the model unchanged, and a pending proposal stays with
                its store or connection path. See Activity profiles for events, structured boundaries, partitions, annotations and handlers.
            </p>
        </app-docsectiontext>
    `
})
export class ActivityBasicsReferenceDoc {}
