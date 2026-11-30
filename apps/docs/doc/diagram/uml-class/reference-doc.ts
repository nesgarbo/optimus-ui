import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-uml-class-reference-doc',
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
                            <td><i>DiagramUmlClassifier</i></td>
                            <td><i>kind</i> class, interface or enumeration; <i>name</i>; <i>headerId</i>; ordered <i>compartments</i>. Optional <i>stereotype</i>, and <i>abstract</i> on a class only.</td>
                        </tr>
                        <tr>
                            <td>Compartments</td>
                            <td>
                                A class or interface has exactly <i>attributes</i> then <i>operations</i>; an enumeration exactly one <i>literals</i>. Each has an <i>id</i>, a <i>kind</i>, ordered <i>rows</i> and optional <i>collapsed</i>. Interface
                                members are public.
                            </td>
                        </tr>
                        <tr>
                            <td>Every row</td>
                            <td>A stable <i>id</i>, a <i>name</i>, and distinct <i>leftPortId</i> and <i>rightPortId</i> across the graph. Renaming changes the text, never the identity.</td>
                        </tr>
                        <tr>
                            <td>Attribute, operation, literal</td>
                            <td>
                                Attribute: <i>visibility</i>, optional <i>type</i>, <i>default</i>, <i>static</i>. Operation: <i>visibility</i>, ordered <i>parameters</i> (name, optional type, default and direction in, out or inout), optional
                                <i>returnType</i>, <i>static</i>, <i>abstract</i>; never both static and abstract. Literal: the common identity only.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramUmlRelationship</i></td>
                            <td>
                                <i>relationship</i> association, aggregation, composition, generalization, realization or dependency; optional <i>source</i> and <i>target</i> ends with <i>role</i>, <i>multiplicity</i> and
                                <i>navigable</i> (association kinds only).
                            </td>
                        </tr>
                        <tr>
                            <td>Factories and reading</td>
                            <td>
                                <i>createDiagramUmlNode(data, placement)</i> builds the node with its compartments and ports; <i>createDiagramUmlRelationship(id, pageId, layerId, source, target, data)</i> builds markers and end labels.
                                <i>umlEnvelope</i>, <i>readDiagramUml</i>, <i>validateDiagramUml</i>, <i>diagramUmlWarnings</i>, <i>umlCompartments</i>, <i>formatDiagramUmlRow</i> and <i>umlRelationshipAppearance</i> read, check and project the data.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramUmlEditor</i></td>
                            <td>
                                <i>create(data, placement)</i>, <i>update(nodeId, data)</i>, <i>connect(id, pageId, layerId, source, target, data)</i> and <i>updateRelationship(id, data, endpoints?)</i>. Updates take the complete desired profile;
                                removing a connected row rejects.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramUmlRoot</i></td>
                            <td><i>editor</i>, <i>warnings</i>, writable <i>status</i>, <i>busy</i> and <i>run(action)</i>; <i>showDefaultStatus</i> defaults to true, set it to false when you show your own feedback.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramUmlInspectorModel</i></td>
                            <td>
                                Explicit <i>entityId</i>, the saved classifier or relationship, compartment and row choices, <i>drafts</i>, <i>readOnly</i>, <i>disabled</i>, <i>feedback</i>, <i>warningCount</i>. Actions: <i>rename</i>,
                                <i>setAbstract</i>, <i>collapse</i>, <i>rowRename</i>, <i>attribute</i>, <i>returnTypeChange</i>, <i>visibilityChange</i>, <i>setFlag</i>, <i>addParameter</i>, <i>parameterChange</i>, <i>removeParameter</i>,
                                <i>move</i>, <i>remove</i>, <i>add</i>, <i>relationshipKind</i>, <i>relationshipEnd</i>, <i>setNavigable</i>. The wrappers <i>abstract</i>, <i>flag</i> and <i>navigate</i> restore a checkbox after a rejection.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Names and stereotypes are at most 128 characters and type or default text at most 256; <i>DIAGRAM_UML_LIMITS</i> lists 100 rows per compartment and 16 parameters per operation. IDs start with a letter or digit and use letters, digits
                and <i>_ . : -</i>, up to 128 characters; keep node, header, compartment, row and port IDs distinct across the graph. An empty name is valid unfinished authoring and produces a completeness warning. Unknown properties, unresolved
                envelopes and unsupported versions are rejected when the module is installed.
            </p>
            <p>
                Content permissions, approval, Undo and Redo apply to every edit, and a rejection leaves the model unchanged. Copy and paste remap classifier, member and port identities through the module. Parameters have no saved IDs: the inspector
                model keeps immutable view records, so track the <i>parameter</i> and never the array index of an editable field. Packages, templates, formal ports, qualified ends, association classes and executable operation bodies are not modeled.
            </p>
        </app-docsectiontext>
    `
})
export class UmlClassReferenceDoc {}
