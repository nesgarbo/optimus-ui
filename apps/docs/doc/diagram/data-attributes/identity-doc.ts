import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-attributes-identity-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The viewport renders these attributes on its scene surfaces. Use the model identities to target an item, and remember that virtualization can replace a rich view with overview geometry.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Attribute</th>
                            <th>Surface</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>data-layer-id</i></td>
                            <td><i>p-diagram-node</i> and the connector SVG</td>
                            <td>The saved layer ID of the record.</td>
                        </tr>
                        <tr>
                            <td><i>data-entity-id</i></td>
                            <td>Node, connector and label surfaces</td>
                            <td>The saved owner or entity identity of that surface.</td>
                        </tr>
                        <tr>
                            <td><i>data-node-id</i></td>
                            <td><i>p-diagram-node</i></td>
                            <td>The saved node ID.</td>
                        </tr>
                        <tr>
                            <td><i>data-node-type</i></td>
                            <td><i>p-diagram-node</i></td>
                            <td>The saved node type.</td>
                        </tr>
                        <tr>
                            <td><i>data-connector-id</i></td>
                            <td>The connector SVG</td>
                            <td>The saved connector ID.</td>
                        </tr>
                        <tr>
                            <td><i>data-label-id</i></td>
                            <td><i>p-diagram-label</i></td>
                            <td>The saved label ID.</td>
                        </tr>
                        <tr>
                            <td><i>data-port-id</i></td>
                            <td>The port control a node draws</td>
                            <td>The saved port ID.</td>
                        </tr>
                        <tr>
                            <td><i>data-diagram-port</i></td>
                            <td>An application element with <i>pDiagramPort</i></td>
                            <td>The existing port ID given to the anchor directive.</td>
                        </tr>
                        <tr>
                            <td><i>data-diagram-field</i></td>
                            <td>An input with <i>pDiagramField</i></td>
                            <td>The key of <i>node.data</i> the field edits.</td>
                        </tr>
                        <tr>
                            <td><i>data-command-id</i></td>
                            <td>A button with <i>pDiagramCommand</i></td>
                            <td>The command ID.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The presence of a record in the store does not guarantee a mounted element with its attribute. Reveal an offscreen item before you assert its rich content. Hidden, clipped and collapsed items follow their ownership and visibility
                rules.
            </p>
        </app-docsectiontext>
    `
})
export class DataAttributesIdentityDoc {}
