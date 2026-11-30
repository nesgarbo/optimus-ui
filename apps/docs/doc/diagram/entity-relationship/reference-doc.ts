import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-entity-relationship-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The saved data and the editing API of the profile.</p>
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
                            <td><i>DiagramErEntity</i></td>
                            <td><i>kind</i> entity, <i>name</i>, stable <i>headerId</i> and <i>fieldsId</i>, ordered <i>fields</i>; optional <i>collapsed</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramErField</i></td>
                            <td>Stable <i>id</i>, <i>name</i>, <i>leftPortId</i>, <i>rightPortId</i> and a required boolean <i>nullable</i>; optional <i>datatype</i>, <i>default</i>, <i>primary</i>, <i>foreign</i>, <i>unique</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramErRelationship</i></td>
                            <td>
                                <i>relationship</i> identifying or non-identifying, optional <i>name</i>, and a <i>source</i> and <i>target</i> end with a <i>cardinality</i> (<i>DIAGRAM_ER_CARDINALITIES</i>: 0..1, 1..1, 0..many, 1..many) and an
                                optional <i>role</i>.
                            </td>
                        </tr>
                        <tr>
                            <td>Factories and reading</td>
                            <td>
                                <i>createDiagramErNode(data, placement)</i>, <i>createDiagramErRelationship(id, pageId, layerId, source, target, data)</i>, <i>erEnvelope</i>, <i>readDiagramEr</i>, <i>validateDiagramEr</i>, <i>diagramErWarnings</i>,
                                <i>erCompartments</i>, <i>formatDiagramErField</i> and <i>erRelationshipAppearance</i>.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramErEditor</i></td>
                            <td><i>create</i>, <i>update(nodeId, data)</i>, <i>connect</i> and <i>updateRelationship(id, data, endpoints?)</i>; descriptions take complete data and may replace both endpoints.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramErRoot</i></td>
                            <td><i>editor</i>, <i>warnings</i>, writable <i>status</i>, <i>busy</i>, <i>run(action)</i> and <i>showDefaultStatus</i> (default true).</td>
                        </tr>
                        <tr>
                            <td><i>DiagramErInspectorModel</i></td>
                            <td>
                                Explicit <i>entityId</i>, entity, field, relationship and binding choices, <i>drafts</i>, <i>readOnly</i>, <i>disabled</i>, <i>feedback</i>, <i>warningCount</i>. Actions: <i>rename</i>, <i>collapse</i>,
                                <i>fieldText</i>, <i>setFieldFlag</i>, <i>move</i>, <i>remove</i>, <i>add</i>, <i>renameRelationship</i>, <i>relationshipKind</i>, <i>roleChange</i>, <i>cardinalityChange</i>, <i>bindChoice</i>, <i>bind</i>;
                                <i>toggle</i> restores a checkbox after a rejection and <i>currentBinding</i> reports the actual endpoint key.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                An entity has at most 100 fields; names are at most 128 characters and datatype or default text at most 256. The active profile rejects unknown properties, unresolved envelopes, unsupported versions, nullable primary fields,
                inconsistent compartment and port presentation, invalid endpoints or cardinalities and unsupported record kinds. Empty names or an entity without a marked primary key give completeness warnings instead. Removing a connected row
                requires reconnecting or removing its relationships first.
            </p>
            <p>
                Edits share history and permissions, and a pending proposal belongs to the store or connection operation that owns it. Copy and paste remap entity, field and port identities through the module. Composite foreign-key mappings,
                composite unique groups, schema catalogs, DDL generation and live database validation are outside this profile.
            </p>
        </app-docsectiontext>
    `
})
export class EntityRelationshipReferenceDoc {}
